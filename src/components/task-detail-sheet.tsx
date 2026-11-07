"use client";

import { useEffect, useState, useTransition } from "react";
import { ExternalLink, Trash2, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { TaskFormFields } from "@/components/task-form-fields";
import { MemberTagPicker } from "@/components/member-picker";
import { createClient } from "@/lib/supabase/client";
import {
  updateTask,
  deleteTask,
  addTaskLink,
  removeTaskLink,
  addChecklistItem,
  toggleChecklistItem,
  removeChecklistItem,
  addTaskComment,
  removeTaskComment,
  tagTaskMember,
  untagTaskMember,
} from "@/lib/actions/tasks";
import { formatProjectActivity } from "@/lib/format-activity";
import type { Profile, TaskComment, TaskHistoryEntry, TaskWithRelations } from "@/lib/types";
import { cn } from "cn";

const FIELD_LABELS: Record<string, string> = {
  created: "Creada",
  status: "Estado",
  priority: "Prioridad",
  criticality: "Criticidad",
  assignee: "Responsable",
  title: "Título",
  start_date: "Fecha inicio",
  due_date: "Fecha fin",
  commitment_date: "Fecha compromiso",
};

export function TaskDetailSheet({
  task,
  projectId,
  statusLabels,
  open,
  onOpenChange,
}: {
  task: TaskWithRelations | null;
  projectId: string;
  statusLabels?: Record<string, string>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [history, setHistory] = useState<TaskHistoryEntry[]>([]);
  const [profileNames, setProfileNames] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentProfiles, setCommentProfiles] = useState<Record<string, Profile>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !task) return;
    let cancelled = false;
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled) setCurrentUserId(data.user?.id ?? null);
    });

    supabase
      .from("task_history")
      .select("id, task_id, changed_by, field_changed, old_value, new_value, changed_at")
      .eq("task_id", task.id)
      .order("changed_at", { ascending: false })
      .then(({ data }) => {
        if (cancelled || !data) return;
        setHistory(data);
        const assigneeIds = data
          .filter((h) => h.field_changed === "assignee")
          .flatMap((h) => [h.old_value, h.new_value]);
        const ids = [
          ...new Set([...data.map((h) => h.changed_by), ...assigneeIds].filter(Boolean)),
        ] as string[];
        if (ids.length) {
          supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", ids)
            .then(({ data: profilesData }) => {
              if (cancelled || !profilesData) return;
              setProfileNames(
                Object.fromEntries(
                  profilesData.map((p) => [p.id, p.full_name || p.email || "—"])
                )
              );
            });
        }
      });

    supabase
      .from("task_comments")
      .select("id, task_id, author_id, content, created_at")
      .eq("task_id", task.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (cancelled || !data) return;
        setComments(data);
        const ids = [...new Set(data.map((c) => c.author_id).filter(Boolean))] as string[];
        if (ids.length) {
          supabase
            .from("profiles")
            .select("id, full_name, email, avatar_url")
            .in("id", ids)
            .then(({ data: profilesData }) => {
              if (cancelled || !profilesData) return;
              setCommentProfiles(Object.fromEntries(profilesData.map((p) => [p.id, p])));
            });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, task]);

  if (!task) return null;

  function handleUpdate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await updateTask(task!.id, projectId, formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleDelete() {
    if (!confirm("¿Eliminar esta tarea? Esta acción no se puede deshacer.")) return;
    startTransition(async () => {
      await deleteTask(task!.id, projectId);
      onOpenChange(false);
    });
  }

  function handleAddLink(formData: FormData) {
    startTransition(async () => {
      try {
        await addTaskLink(task!.id, projectId, formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleTagMember(profile: { id: string }) {
    startTransition(async () => {
      try {
        await tagTaskMember(task!.id, projectId, profile.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleUntagMember(userId: string) {
    startTransition(() => untagTaskMember(task!.id, projectId, userId));
  }

  function handleAddChecklistItem(formData: FormData) {
    const content = String(formData.get("content") ?? "");
    startTransition(async () => {
      try {
        await addChecklistItem(task!.id, projectId, content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleToggleChecklistItem(itemId: string, done: boolean) {
    startTransition(() => toggleChecklistItem(itemId, projectId, done));
  }

  function handleRemoveChecklistItem(itemId: string) {
    startTransition(() => removeChecklistItem(itemId, projectId));
  }

  function handleAddComment(formData: FormData) {
    const content = String(formData.get("content") ?? "");
    startTransition(async () => {
      try {
        await addTaskComment(task!.id, projectId, content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleRemoveComment(commentId: string) {
    startTransition(() => removeTaskComment(commentId, projectId));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Detalle de la tarea</SheetTitle>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-6">
          <form
            key={`${task.id}-${task.updated_at}`}
            action={handleUpdate}
            className="flex flex-col gap-4"
          >
            <TaskFormFields
              projectId={projectId}
              assigneeProfile={task.assignee}
              defaultValues={task}
              statusLabels={statusLabels}
            />
            {error && <p className="text-small text-priority-urgent">{error}</p>}
            <div className="flex items-center justify-between">
              <Button type="submit" disabled={pending}>
                {pending ? "Guardando..." : "Guardar cambios"}
              </Button>
              <Button type="button" variant="ghost" onClick={handleDelete}>
                <Trash2 className="size-4" />
                Eliminar
              </Button>
            </div>
          </form>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Enlaces</p>
            <div className="flex flex-col gap-2">
              {task.task_links?.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                >
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 truncate text-small text-brand hover:underline"
                  >
                    <ExternalLink className="size-3.5 shrink-0" />
                    <span className="truncate">{link.label || link.url}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(() => removeTaskLink(link.id, projectId))
                    }
                    className="text-text-muted hover:text-priority-urgent"
                    aria-label="Quitar enlace"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form action={handleAddLink} className="flex gap-2">
              <Input name="url" placeholder="https://..." required className="flex-1" />
              <Input name="label" placeholder="Etiqueta" className="w-28" />
              <Button type="submit" variant="outline" size="sm">
                Añadir
              </Button>
            </form>
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Checklist</p>
            <div className="flex flex-col gap-1.5">
              {[...task.task_checklist_items]
                .sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-md border border-border px-3 py-2"
                  >
                    <Checkbox
                      checked={item.is_done}
                      onCheckedChange={(checked) =>
                        handleToggleChecklistItem(item.id, !!checked)
                      }
                    />
                    <span
                      className={cn(
                        "flex-1 text-small",
                        item.is_done ? "text-text-muted line-through" : "text-text-primary"
                      )}
                    >
                      {item.content}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(item.id)}
                      className="text-text-muted hover:text-priority-urgent"
                      aria-label="Quitar ítem"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              {task.task_checklist_items.length === 0 && (
                <p className="text-small text-text-muted">Sin ítems todavía.</p>
              )}
            </div>
            <form action={handleAddChecklistItem} className="flex gap-2">
              <Input name="content" placeholder="Nuevo ítem..." required className="flex-1" />
              <Button type="submit" variant="outline" size="sm">
                Añadir
              </Button>
            </form>
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Miembros etiquetados</p>
            <MemberTagPicker
              initialTagged={task.task_tagged_members.map((t) => t.profile)}
              onAdd={handleTagMember}
              onRemove={handleUntagMember}
              scope={{ projectId }}
            />
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Comentarios</p>
            <form action={handleAddComment} className="flex flex-col gap-2">
              <Textarea name="content" placeholder="Escribí un comentario..." required />
              <Button type="submit" variant="outline" size="sm" className="self-end">
                Comentar
              </Button>
            </form>
            {comments.length === 0 ? (
              <p className="text-small text-text-muted">Sin comentarios todavía.</p>
            ) : (
              <ol className="flex flex-col">
                {comments.map((comment, i) => {
                  const isLast = i === comments.length - 1;
                  const profile = comment.author_id ? commentProfiles[comment.author_id] : null;
                  const authorLabel = profile?.full_name || profile?.email || "—";
                  return (
                    <li key={comment.id} className={cn("flex gap-3", !isLast && "pb-4")}>
                      <span className="w-16 shrink-0 pt-1 text-right text-caption text-text-muted">
                        {formatProjectActivity(new Date(comment.created_at))}
                      </span>
                      <div className="flex flex-col items-center">
                        <span className="mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-brand bg-surface" />
                        {!isLast && <span className="w-px flex-1 bg-border" />}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Avatar size="sm">
                              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt="" />}
                              <AvatarFallback>{authorLabel.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <span className="truncate text-small font-medium text-text-primary">
                              {authorLabel}
                            </span>
                          </div>
                          {comment.author_id === currentUserId && (
                            <button
                              type="button"
                              onClick={() => handleRemoveComment(comment.id)}
                              className="shrink-0 text-text-muted hover:text-priority-urgent"
                              aria-label="Eliminar comentario"
                            >
                              <X className="size-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap break-words text-small text-text-primary">
                          {comment.content}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Histórico</p>
            {history.length === 0 ? (
              <p className="text-small text-text-muted">Sin movimientos registrados.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {history.map((entry) => {
                  const display = (value: string | null) => {
                    if (!value) return "Sin asignar";
                    if (entry.field_changed === "assignee") {
                      return profileNames[value] ?? "…";
                    }
                    return value;
                  };
                  return (
                    <li key={entry.id} className="flex flex-col gap-0.5 border-l-2 border-border pl-3">
                      <p className="text-small text-text-primary">
                        <span className="font-medium">
                          {FIELD_LABELS[entry.field_changed] ?? entry.field_changed}
                        </span>
                        {entry.field_changed !== "created" && (
                          <>
                            {" "}
                            {entry.old_value ? `de "${display(entry.old_value)}" ` : ""}
                            a &quot;{display(entry.new_value)}&quot;
                          </>
                        )}
                      </p>
                      <p className="text-caption text-text-muted">
                        {entry.changed_by ? profileNames[entry.changed_by] ?? "…" : "Sistema"} ·{" "}
                        {new Date(entry.changed_at).toLocaleString("es")}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
