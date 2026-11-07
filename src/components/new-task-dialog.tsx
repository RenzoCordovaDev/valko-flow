"use client";

import { useState, useTransition } from "react";
import {
  Calendar as CalendarIcon,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flag,
  Link2,
  Plus,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MemberCombobox, MemberTagPicker } from "@/components/member-picker";
import { TaskClassificationFields } from "@/components/task-form-fields";
import { DatePickerField } from "@/components/date-picker-field";
import { TitleField, DescriptionField } from "@/components/task-text-fields";
import { createTask, addTaskLink, tagTaskMember } from "@/lib/actions/tasks";
import type { Profile, TaskCriticality, TaskPriority, TaskStatus } from "@/lib/types";
import { cn } from "cn";

function IllustrationStack() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex w-40 flex-col gap-2.5 rounded-2xl border border-white/50 bg-surface/90 p-3.5 shadow-xl backdrop-blur-sm">
        {[72, 56, 64].map((width, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Check className="size-2.5" />
            </span>
            <span className="h-1.5 rounded-full bg-border" style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function IllustrationPanel() {
  return (
    <div className="hidden w-60 shrink-0 flex-col justify-between gap-6 bg-gradient-to-br from-brand-subtle via-brand-subtle/50 to-surface p-6 sm:flex">
      <div className="flex flex-col gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-brand/30">
          <CheckCircle2 className="size-5" />
        </div>
        <div>
          <h2 className="text-h3 font-semibold text-text-primary">Nueva tarea</h2>
          <p className="mt-1 text-small text-text-secondary">
            Organizá, asigná y dale seguimiento a tus tareas.
          </p>
        </div>
      </div>

      <IllustrationStack />

      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface/80 px-3 py-2.5 shadow-sm">
        <Zap className="size-3.5 shrink-0 text-brand" />
        <span className="flex-1 text-caption text-text-secondary">Atajo rápido</span>
        <kbd className="shrink-0 rounded-md border border-border bg-surface-secondary px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
          Ctrl+Enter
        </kbd>
      </div>
    </div>
  );
}

function CollapsibleSection({
  icon: Icon,
  title,
  optional,
  defaultOpen = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  optional?: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
      >
        <Icon className="size-4 shrink-0 text-text-muted" />
        <span className="text-small font-medium text-text-primary">{title}</span>
        {optional && (
          <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-caption font-medium text-brand">
            Opcional
          </span>
        )}
        <ChevronDown
          className={cn(
            "ml-auto size-4 shrink-0 text-text-muted transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180"
          )}
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-3 border-t border-border p-3">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface PendingLink {
  url: string;
  label: string;
}

function linkDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function NewTaskDialog({
  projectId,
  defaultStatus,
  statusLabels,
  trigger,
}: {
  projectId: string;
  defaultStatus?: TaskStatus;
  statusLabels?: Record<string, string>;
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [createAnother, setCreateAnother] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const [status, setStatus] = useState<TaskStatus>(defaultStatus ?? "new");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [criticality, setCriticality] = useState<TaskCriticality>("medium");

  const [pendingTagged, setPendingTagged] = useState<Profile[]>([]);
  const [pendingLinks, setPendingLinks] = useState<PendingLink[]>([]);
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createTask(projectId, formData);

        for (const profile of pendingTagged) {
          await tagTaskMember(id, projectId, profile.id);
        }
        for (const link of pendingLinks) {
          const linkForm = new FormData();
          linkForm.set("url", link.url);
          linkForm.set("label", link.label);
          await addTaskLink(id, projectId, linkForm);
        }

        if (createAnother) {
          setPendingTagged([]);
          setPendingLinks([]);
          setStatus(defaultStatus ?? "new");
          setPriority("medium");
          setCriticality("medium");
          setFormKey((k) => k + 1);
        } else {
          handleOpenChange(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      e.currentTarget.requestSubmit();
    }
  }

  function handleAddLink() {
    const url = newLinkUrl.trim();
    const label = newLinkLabel.trim();
    if (!url) return;
    setPendingLinks((links) => [...links, { url, label }]);
    setNewLinkUrl("");
    setNewLinkLabel("");
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setError(null);
      setPendingTagged([]);
      setPendingLinks([]);
      setCreateAnother(false);
      setFormKey((k) => k + 1);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <Plus className="size-4" />
              Nueva tarea
            </Button>
          )
        }
      />
      <DialogContent
        showCloseButton
        className="flex max-h-[90vh] w-full max-w-[calc(100%-2rem)] flex-col overflow-hidden p-0 sm:max-w-3xl sm:flex-row"
      >
        <IllustrationPanel />

        <form
          key={formKey}
          action={handleSubmit}
          onKeyDown={handleKeyDown}
          className="flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto p-5">
            <div className="flex flex-col gap-4">
              <TitleField />
              <DescriptionField />

              <TaskClassificationFields
                status={status}
                onStatusChange={setStatus}
                priority={priority}
                onPriorityChange={setPriority}
                criticality={criticality}
                onCriticalityChange={setCriticality}
                statusLabels={statusLabels}
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="assignee_id">Responsable</Label>
                  <MemberCombobox name="assignee_id" scope={{ projectId }} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Miembros etiquetados</Label>
                  <div className="flex h-9 items-center">
                    <MemberTagPicker
                      initialTagged={[]}
                      onAdd={(profile) =>
                        setPendingTagged((t) =>
                          t.some((p) => p.id === profile.id) ? t : [...t, profile]
                        )
                      }
                      onRemove={(userId) =>
                        setPendingTagged((t) => t.filter((p) => p.id !== userId))
                      }
                      scope={{ projectId }}
                    />
                  </div>
                </div>
              </div>

              <CollapsibleSection icon={CalendarIcon} title="Planificación" optional defaultOpen>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <DatePickerField icon={CalendarDays} label="Fecha inicio" name="start_date" className="w-full" />
                  <DatePickerField icon={CalendarCheck} label="Fecha fin" name="due_date" className="w-full" />
                  <DatePickerField icon={Flag} label="Fecha compromiso" name="commitment_date" className="w-full" />
                </div>
              </CollapsibleSection>

              <CollapsibleSection icon={Link2} title="Enlaces y recursos" optional>
                <div className="flex flex-col gap-2">
                  {pendingLinks.map((link, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand">
                        <Link2 className="size-3.5" />
                      </span>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 flex-1 flex-col hover:underline"
                      >
                        <span className="truncate text-small font-medium text-text-primary">
                          {link.label || linkDomain(link.url)}
                        </span>
                        <span className="truncate text-caption text-text-muted">
                          {linkDomain(link.url)}
                        </span>
                      </a>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Abrir enlace"
                        className="shrink-0 text-text-muted hover:text-brand"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setPendingLinks((links) => links.filter((_, idx) => idx !== i))}
                        aria-label="Quitar enlace"
                        className="shrink-0 text-text-muted hover:text-priority-urgent"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLink();
                      }
                    }}
                    placeholder="https://..."
                    className="flex-[3]"
                  />
                  <Input
                    value={newLinkLabel}
                    onChange={(e) => setNewLinkLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLink();
                      }
                    }}
                    placeholder="Etiqueta"
                    className="flex-[2]"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAddLink}>
                    Añadir
                  </Button>
                </div>
              </CollapsibleSection>

              {error && <p className="text-small text-priority-urgent">{error}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-secondary/40 px-5 py-3">
            <label className="flex items-center gap-2 text-small text-text-secondary">
              <Checkbox checked={createAnother} onCheckedChange={(c) => setCreateAnother(!!c)} />
              Crear y agregar otra
            </label>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={pending}>
                <Plus className="size-4" />
                {pending ? "Creando..." : "Crear tarea"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
