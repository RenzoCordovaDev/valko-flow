"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import {
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Flag,
  Link2,
  Loader2,
  MoreVertical,
  Pencil,
  PlusCircle,
  RefreshCcw,
  ShieldAlert,
  Trash2,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { TaskFormFields } from "@/components/task-form-fields";
import { MemberTagPicker } from "@/components/member-picker";
import { STATUS_ACCENT_BG } from "@/lib/status-colors";
import { PRIORITY_DOT_CLASSES } from "@/components/priority-badge";
import { CRITICALITY_DOT_CLASSES } from "@/components/criticality-badge";
import { createClient } from "@/lib/supabase/client";
import {
  updateTask,
  deleteTask,
  addTaskLink,
  updateTaskLink,
  removeTaskLink,
  addChecklistItem,
  toggleChecklistItem,
  updateChecklistItemContent,
  removeChecklistItem,
  addTaskComment,
  removeTaskComment,
  tagTaskMember,
  untagTaskMember,
} from "@/lib/actions/tasks";
import { formatProjectActivity } from "@/lib/format-activity";
import { formatTaskDate, getTaskDateChips, type DateChipTone } from "@/lib/task-date-context";
import { renderInlineMarkdown } from "@/lib/inline-markdown";
import {
  CRITICALITY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  type ChecklistItem,
  type Profile,
  type TaskComment,
  type TaskHistoryEntry,
  type TaskLink,
  type TaskWithRelations,
} from "@/lib/types";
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

const HISTORY_ICONS: Record<string, LucideIcon> = {
  created: PlusCircle,
  status: RefreshCcw,
  priority: Flag,
  criticality: ShieldAlert,
  assignee: UserRound,
  title: Pencil,
  start_date: CalendarDays,
  due_date: CalendarCheck,
  commitment_date: Flag,
};

const CHIP_TONE_CLASSES: Record<DateChipTone, string> = {
  danger: "bg-priority-urgent/10 text-priority-urgent",
  warning: "bg-status-blocked-bg text-status-blocked-text",
  info: "bg-brand-subtle text-brand",
};

// Un insert local (Supabase cerca) puede resolver en pocos milisegundos,
// demasiado rápido para que el loader del botón se perciba. "finish" se
// agenda para que el loader quede visible al menos este tiempo desde que
// arrancó, aunque el dato ya haya llegado antes.
const MIN_PENDING_MS = 400;

function useAddingIndicator() {
  const [pending, setPending] = useState(false);
  const startedAtRef = useRef(0);

  function begin() {
    startedAtRef.current = Date.now();
    // Se llama desde un <form action={fn}>, que React envuelve en una
    // transición implícita: sin flushSync, este setState quedaría agrupado
    // (baja prioridad) con el que lo apaga después y nunca llegaría a
    // pintarse una vez solo. flushSync fuerza a mostrarlo de inmediato.
    flushSync(() => setPending(true));
  }

  function finish() {
    const remaining = MIN_PENDING_MS - (Date.now() - startedAtRef.current);
    if (remaining > 0) {
      setTimeout(() => setPending(false), remaining);
    } else {
      setPending(false);
    }
  }

  // Para errores u otros cortes donde no tiene sentido esperar el mínimo.
  function reset() {
    setPending(false);
  }

  return { pending, begin, finish, reset };
}

function initialOf(profile: Profile | null | undefined) {
  return (profile?.full_name || profile?.email || "?").charAt(0).toUpperCase();
}

function linkDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function DateTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-secondary/50 px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-caption text-text-muted">
        <Icon className="size-3.5" />
        {label}
      </span>
      <span className="text-small font-medium text-text-primary">{value}</span>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-small text-text-muted">
      {text}
    </p>
  );
}

function ChecklistItemRow({
  item,
  editing,
  onToggle,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRemove,
}: {
  item: ChecklistItem;
  editing: boolean;
  onToggle: (done: boolean) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (content: string) => void;
  onRemove: () => void;
}) {
  if (editing) {
    return (
      <form
        action={(formData) => onSaveEdit(String(formData.get("content") ?? ""))}
        className="flex items-center gap-2 rounded-lg border border-brand/40 bg-surface px-2.5 py-1.5"
      >
        <Input
          name="content"
          defaultValue={item.content}
          autoFocus
          required
          className="h-8 flex-1"
        />
        <Button type="submit" size="sm">
          Guardar
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancelEdit}>
          Cancelar
        </Button>
      </form>
    );
  }

  return (
    <div className="group flex items-center gap-2 rounded-lg border border-border px-3 py-2 transition-colors hover:border-border-strong">
      <Checkbox checked={item.is_done} onCheckedChange={(checked) => onToggle(!!checked)} />
      <span
        className={cn(
          "flex-1 text-small",
          item.is_done ? "text-text-muted line-through" : "text-text-primary"
        )}
      >
        {item.content}
      </span>
      <div className="flex shrink-0 items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={onStartEdit}
          className="text-text-muted hover:text-brand"
          aria-label="Editar ítem"
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="text-text-muted hover:text-priority-urgent"
          aria-label="Quitar ítem"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function TaskLinkRow({
  link,
  editing,
  onStartEdit,
  onCancelEdit,
  onSave,
  onRemove,
}: {
  link: TaskLink;
  editing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSave: (formData: FormData) => void;
  onRemove: () => void;
}) {
  if (editing) {
    return (
      <form
        action={onSave}
        className="flex flex-col gap-2 rounded-lg border border-brand/40 bg-surface px-2.5 py-2 sm:flex-row sm:items-center"
      >
        <Input name="url" defaultValue={link.url} required autoFocus className="h-8 flex-[3]" />
        <Input name="label" defaultValue={link.label ?? ""} placeholder="Etiqueta" className="h-8 flex-[2]" />
        <div className="flex shrink-0 gap-2">
          <Button type="submit" size="sm">
            Guardar
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onCancelEdit}>
            Cancelar
          </Button>
        </div>
      </form>
    );
  }

  const domain = linkDomain(link.url);

  return (
    <div className="group flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 transition-colors hover:border-border-strong">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand">
        <Link2 className="size-4" />
      </span>
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer"
        className="flex min-w-0 flex-1 flex-col hover:underline"
      >
        <span className="truncate text-small font-medium text-text-primary">
          {link.label || domain}
        </span>
        <span className="truncate text-caption text-text-muted">{domain}</span>
      </a>
      <div className="flex shrink-0 items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer"
          aria-label="Abrir enlace"
          className="text-text-muted hover:text-brand"
        >
          <ExternalLink className="size-3.5" />
        </a>
        <button
          type="button"
          onClick={onStartEdit}
          className="text-text-muted hover:text-brand"
          aria-label="Editar enlace"
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="text-text-muted hover:text-priority-urgent"
          aria-label="Quitar enlace"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function TaskDetailSheet({
  task,
  projectId,
  projectName,
  statusLabels,
  open,
  onOpenChange,
}: {
  task: TaskWithRelations | null;
  projectId: string;
  projectName?: string;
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
  const [isEditing, setIsEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(null);
  const checklistAdding = useAddingIndicator();
  const linkAdding = useAddingIndicator();
  const commentAdding = useAddingIndicator();

  // Al cambiar de tarea (no en cada refetch de la misma tarea) vuelve al
  // modo vista: evita que una actualización en vivo (realtime) saque al
  // usuario de edición a mitad de un cambio. Se compara en el render (no en
  // un efecto) siguiendo el mismo patrón ya usado en projects-grid.tsx.
  const [syncedTaskId, setSyncedTaskId] = useState<string | null>(task?.id ?? null);
  if ((task?.id ?? null) !== syncedTaskId) {
    setSyncedTaskId(task?.id ?? null);
    setIsEditing(false);
    setDirty(false);
    setEditingLinkId(null);
    setEditingChecklistId(null);
    checklistAdding.reset();
    linkAdding.reset();
    commentAdding.reset();
  }

  // El botón de "Añadir" muestra el loader hasta que el ítem realmente
  // aparece en los datos del padre (no solo hasta que el insert responde),
  // para que no haya un hueco entre "dejó de girar" y "ya lo veo en la lista".
  // Se compara en el render (no en un efecto), mismo patrón que arriba.
  const [syncedChecklistItems, setSyncedChecklistItems] = useState(
    task?.task_checklist_items ?? null
  );
  if (task && task.task_checklist_items !== syncedChecklistItems) {
    setSyncedChecklistItems(task.task_checklist_items);
    checklistAdding.finish();
  }

  const [syncedTaskLinks, setSyncedTaskLinks] = useState(task?.task_links ?? null);
  if (task && task.task_links !== syncedTaskLinks) {
    setSyncedTaskLinks(task.task_links);
    linkAdding.finish();
  }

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
        commentAdding.finish();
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
    // commentAdding se recrea en cada render (sus métodos no son estables),
    // incluirlo dispararía este efecto de más; solo importa [open, task].
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  if (!task) return null;

  function handleOpenChange(next: boolean) {
    if (!next && isEditing && dirty) {
      if (!confirm("Tenés cambios sin guardar. ¿Cerrar de todas formas?")) return;
    }
    onOpenChange(next);
  }

  function handleUpdate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await updateTask(task!.id, projectId, formData);
        setIsEditing(false);
        setDirty(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleCancelEdit() {
    if (dirty && !confirm("¿Descartar los cambios sin guardar?")) return;
    setIsEditing(false);
    setDirty(false);
  }

  function handleDelete() {
    if (!confirm("¿Eliminar esta tarea? Esta acción no se puede deshacer.")) return;
    startTransition(async () => {
      await deleteTask(task!.id, projectId);
      onOpenChange(false);
    });
  }

  function handleAddLink(formData: FormData) {
    linkAdding.begin();
    startTransition(async () => {
      try {
        await addTaskLink(task!.id, projectId, formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
        linkAdding.reset();
      }
    });
  }

  function handleSaveLink(linkId: string, formData: FormData) {
    startTransition(async () => {
      try {
        await updateTaskLink(linkId, projectId, formData);
        setEditingLinkId(null);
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
    checklistAdding.begin();
    startTransition(async () => {
      try {
        await addChecklistItem(task!.id, projectId, content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
        checklistAdding.reset();
      }
    });
  }

  function handleToggleChecklistItem(itemId: string, done: boolean) {
    startTransition(() => toggleChecklistItem(itemId, projectId, done));
  }

  function handleSaveChecklistItem(itemId: string, content: string) {
    startTransition(async () => {
      try {
        await updateChecklistItemContent(itemId, projectId, content);
        setEditingChecklistId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleRemoveChecklistItem(itemId: string) {
    startTransition(() => removeChecklistItem(itemId, projectId));
  }

  function handleAddComment(formData: FormData) {
    const content = String(formData.get("content") ?? "");
    commentAdding.begin();
    startTransition(async () => {
      try {
        await addTaskComment(task!.id, projectId, content);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
        commentAdding.reset();
      }
    });
  }

  function handleRemoveComment(commentId: string) {
    startTransition(() => removeTaskComment(commentId, projectId));
  }

  const checklistItems = [...task.task_checklist_items].sort((a, b) =>
    a.created_at < b.created_at ? -1 : 1
  );
  const checklistDone = checklistItems.filter((i) => i.is_done).length;
  const checklistTotal = checklistItems.length;
  const checklistPct = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;
  const dateChips = getTaskDateChips(task);
  const showPlanning = Boolean(
    dateChips.length || task.start_date || task.due_date || task.commitment_date
  );
  const statusLabel = statusLabels?.[task.status] ?? STATUS_LABELS[task.status];

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        showCloseButton={false}
        className="flex flex-col gap-0 overflow-hidden p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[683px]"
      >
        <div className="sticky top-0 z-10 flex flex-col gap-3 border-b border-border bg-surface px-5 pt-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex min-w-0 items-center gap-1 text-caption font-medium text-text-muted">
              {projectName && <span className="truncate">{projectName}</span>}
              <ChevronRight className="size-3 shrink-0" />
              <span className="shrink-0 text-text-secondary">Detalle de tarea</span>
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {!isEditing && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary"
                    aria-label="Más acciones"
                  >
                    <MoreVertical className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setIsEditing(true)}>
                      <Pencil className="size-3.5" />
                      Editar tarea
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={handleDelete}>
                      <Trash2 className="size-3.5" />
                      Eliminar tarea
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <button
                type="button"
                onClick={() => handleOpenChange(false)}
                aria-label="Cerrar"
                className="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {!isEditing && (
            <div className="flex flex-col gap-2">
              <h2 className="text-h2 font-semibold break-words text-text-primary">{task.title}</h2>
              {task.description && (
                <div className="flex flex-col gap-1 text-small text-text-secondary [&_a]:break-all [&_ol]:flex [&_ol]:flex-col [&_ul]:flex [&_ul]:flex-col">
                  {renderInlineMarkdown(task.description)}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-small font-medium text-text-secondary">
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", STATUS_ACCENT_BG[task.status])}
                    aria-hidden="true"
                  />
                  {statusLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 text-small font-medium text-text-secondary">
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", PRIORITY_DOT_CLASSES[task.priority])}
                    aria-hidden="true"
                  />
                  Prioridad {PRIORITY_LABELS[task.priority]}
                </span>
                <span className="inline-flex items-center gap-1.5 text-small font-medium text-text-secondary">
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", CRITICALITY_DOT_CLASSES[task.criticality])}
                    aria-hidden="true"
                  />
                  Criticidad {CRITICALITY_LABELS[task.criticality]}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-col gap-6 px-5 py-5">
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary/50 px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar size="lg" className="size-14">
                    {task.assignee?.avatar_url && (
                      <AvatarImage src={task.assignee.avatar_url} alt="" />
                    )}
                    <AvatarFallback className="text-base font-semibold">
                      {initialOf(task.assignee)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-h3 font-semibold text-text-primary">
                      {task.assignee?.full_name || task.assignee?.email || "Sin asignar"}
                    </span>
                    <span className="text-caption text-text-muted">Responsable principal</span>
                  </div>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="shrink-0 text-caption font-medium text-brand hover:underline"
                  >
                    Cambiar
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-caption text-text-muted">Miembros etiquetados</span>
                <MemberTagPicker
                  initialTagged={task.task_tagged_members.map((t) => t.profile)}
                  onAdd={handleTagMember}
                  onRemove={handleUntagMember}
                  scope={{ projectId }}
                />
              </div>
            </section>

            {(isEditing || showPlanning) && <Separator />}

            {isEditing ? (
              <form
                id="task-edit-form"
                key={`${task.id}-${task.updated_at}`}
                action={handleUpdate}
                onChange={() => setDirty(true)}
                onInput={() => setDirty(true)}
                className="flex flex-col gap-4"
              >
                <TaskFormFields
                  projectId={projectId}
                  assigneeProfile={task.assignee}
                  defaultValues={task}
                  statusLabels={statusLabels}
                />
              </form>
            ) : (
              showPlanning && (
                <section className="flex flex-col gap-3">
                  <h3 className="text-caption font-semibold text-text-muted uppercase tracking-wide">
                    Planificación
                  </h3>
                  {dateChips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {dateChips.map((chip) => (
                        <span
                          key={chip.label}
                          className={cn(
                            "rounded-full px-2.5 py-1 text-caption font-medium",
                            CHIP_TONE_CLASSES[chip.tone]
                          )}
                        >
                          {chip.label}
                        </span>
                      ))}
                    </div>
                  )}
                  {(task.start_date || task.due_date) && (
                    <div className="grid grid-cols-2 gap-2">
                      {task.start_date && (
                        <DateTile icon={CalendarDays} label="Fecha inicio" value={formatTaskDate(task.start_date)} />
                      )}
                      {task.due_date && (
                        <DateTile icon={CalendarCheck} label="Fecha fin" value={formatTaskDate(task.due_date)} />
                      )}
                    </div>
                  )}
                  {task.commitment_date && (
                    <DateTile icon={Flag} label="Fecha compromiso" value={formatTaskDate(task.commitment_date)} />
                  )}
                </section>
              )
            )}

            {error && <p className="text-small text-priority-urgent">{error}</p>}

            <Separator />

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-caption font-semibold text-text-muted uppercase tracking-wide">
                  Checklist
                </h3>
                {checklistTotal > 0 && (
                  <span className="text-caption text-text-muted">
                    {checklistDone}/{checklistTotal}
                  </span>
                )}
              </div>
              {checklistTotal > 0 && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-200 motion-reduce:transition-none"
                    style={{ width: `${checklistPct}%` }}
                  />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                {checklistItems.map((item) => (
                  <ChecklistItemRow
                    key={item.id}
                    item={item}
                    editing={editingChecklistId === item.id}
                    onToggle={(done) => handleToggleChecklistItem(item.id, done)}
                    onStartEdit={() => setEditingChecklistId(item.id)}
                    onCancelEdit={() => setEditingChecklistId(null)}
                    onSaveEdit={(content) => handleSaveChecklistItem(item.id, content)}
                    onRemove={() => handleRemoveChecklistItem(item.id)}
                  />
                ))}
                {checklistTotal === 0 && (
                  <EmptyState text="Sin ítems todavía. Agregá el primero para hacer seguimiento." />
                )}
              </div>
              <form action={handleAddChecklistItem} className="flex gap-2">
                <Input name="content" placeholder="Nuevo ítem..." required className="flex-1" />
                <Button type="submit" variant="outline" size="sm" disabled={checklistAdding.pending}>
                  {checklistAdding.pending && <Loader2 className="size-3.5 animate-spin" />}
                  Añadir
                </Button>
              </form>
            </section>

            <Separator />

            <section className="flex flex-col gap-3">
              <h3 className="text-caption font-semibold text-text-muted uppercase tracking-wide">
                Enlaces y recursos
              </h3>
              <div className="flex flex-col gap-2">
                {task.task_links?.map((link) => (
                  <TaskLinkRow
                    key={link.id}
                    link={link}
                    editing={editingLinkId === link.id}
                    onStartEdit={() => setEditingLinkId(link.id)}
                    onCancelEdit={() => setEditingLinkId(null)}
                    onSave={(formData) => handleSaveLink(link.id, formData)}
                    onRemove={() => startTransition(() => removeTaskLink(link.id, projectId))}
                  />
                ))}
                {(!task.task_links || task.task_links.length === 0) && (
                  <EmptyState text="Sin enlaces todavía." />
                )}
              </div>
              <form action={handleAddLink} className="flex gap-2">
                <Input name="url" placeholder="https://..." required className="flex-[3]" />
                <Input name="label" placeholder="Etiqueta" className="flex-[2]" />
                <Button type="submit" variant="outline" size="sm" disabled={linkAdding.pending}>
                  {linkAdding.pending && <Loader2 className="size-3.5 animate-spin" />}
                  Añadir
                </Button>
              </form>
            </section>

            <Separator />

            <section className="flex flex-col gap-3">
              <h3 className="text-caption font-semibold text-text-muted uppercase tracking-wide">
                Conversación
              </h3>
              <form action={handleAddComment} className="flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary/40 p-2.5">
                <Textarea
                  name="content"
                  placeholder="Escribí un comentario o actualización..."
                  required
                  className="border-none bg-transparent px-0.5 shadow-none focus-visible:ring-0"
                />
                <Button type="submit" variant="default" size="sm" className="self-end" disabled={commentAdding.pending}>
                  {commentAdding.pending && <Loader2 className="size-3.5 animate-spin" />}
                  Comentar
                </Button>
              </form>
              {comments.length === 0 ? (
                <EmptyState text="Sin comentarios todavía." />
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
            </section>

            <Separator />

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-caption font-semibold text-text-muted uppercase tracking-wide">
                  Actividad e histórico
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryOpen((o) => !o)}
                  className="flex items-center gap-1 text-caption text-text-muted hover:text-text-primary"
                >
                  {history.length} {history.length === 1 ? "evento" : "eventos"}
                  <ChevronDown
                    className={cn("size-3.5 transition-transform", historyOpen && "rotate-180")}
                  />
                </button>
              </div>
              {historyOpen &&
                (history.length === 0 ? (
                  <EmptyState text="Sin movimientos registrados." />
                ) : (
                  <ol className="flex flex-col">
                    {history.map((entry, i) => {
                      const isLast = i === history.length - 1;
                      const Icon = HISTORY_ICONS[entry.field_changed] ?? RefreshCcw;
                      const display = (value: string | null) => {
                        if (!value) return "Sin asignar";
                        if (entry.field_changed === "assignee") {
                          return profileNames[value] ?? "…";
                        }
                        return value;
                      };
                      return (
                        <li key={entry.id} className={cn("flex gap-3", !isLast && "pb-4")}>
                          <span className="w-16 shrink-0 pt-1 text-right text-caption text-text-muted">
                            {formatProjectActivity(new Date(entry.changed_at))}
                          </span>
                          <div className="flex flex-col items-center">
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-muted">
                              <Icon className="size-3" />
                            </span>
                            {!isLast && <span className="w-px flex-1 bg-border" />}
                          </div>
                          <div className="flex-1 pb-0.5">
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
                              {entry.changed_by ? profileNames[entry.changed_by] ?? "…" : "Sistema"}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ))}
            </section>
          </div>
        </div>

        {isEditing && (
          <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-border bg-surface px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={handleDelete}
              className="text-priority-urgent hover:bg-priority-urgent/10 hover:text-priority-urgent"
            >
              <Trash2 className="size-4" />
              Eliminar
            </Button>
            <div className="flex items-center justify-end gap-2">
              {dirty && (
                <span className="hidden items-center gap-1.5 rounded-full bg-status-blocked-bg px-2.5 py-1 text-caption font-medium text-status-blocked-text md:inline-flex">
                  Cambios sin guardar
                </span>
              )}
              <Button type="button" variant="ghost" onClick={handleCancelEdit}>
                Cancelar
              </Button>
              <Button type="submit" form="task-edit-form" disabled={pending}>
                {pending ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
