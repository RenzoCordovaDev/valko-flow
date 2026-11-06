"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Flame, FolderInput, MoreVertical, Tag, Trash2, Workflow } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { AssociateProjectDialog } from "@/components/notes/associate-project-dialog";
import { TagMembersDialog } from "@/components/notes/tag-members-dialog";
import type { NoteWithProject, ProjectOption } from "@/components/notes/notes-list";
import { useNoteActions } from "@/hooks/use-note-actions";
import { resolveProjectVisual } from "@/lib/project-visuals";
import { formatProjectActivity } from "@/lib/format-activity";
import type { Profile } from "@/lib/types";
import { cn } from "cn";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Resalta las menciones "@Nombre" que coinciden con alguien etiquetado en
// la nota, para que se note que la mención realmente etiquetó a esa
// persona (y no quedó como texto suelto). Los nombres más largos van
// primero para que "Juan Pérez" no quede cortado en solo "Juan".
function renderNoteContent(content: string, taggedProfiles: Profile[]) {
  const names = [
    ...new Set(taggedProfiles.map((p) => p.full_name || p.email).filter((n): n is string => !!n)),
  ].sort((a, b) => b.length - a.length);

  if (names.length === 0) return content;

  const pattern = new RegExp(`(@(?:${names.map(escapeRegExp).join("|")}))`, "g");
  return content.split(pattern).map((part, i) =>
    part.startsWith("@") && names.includes(part.slice(1)) ? (
      <span key={i} className="rounded bg-brand-subtle px-1 font-medium text-brand">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function NoteCard({
  note,
  projects,
  profiles,
  isOwner,
}: {
  note: NoteWithProject;
  projects: ProjectOption[];
  profiles: Profile[];
  isOwner: boolean;
}) {
  const { pending, convert, remove, togglePriority } = useNoteActions(note);
  const [associateOpen, setAssociateOpen] = useState(false);
  const [tagOpen, setTagOpen] = useState(false);
  const converted = !!note.converted_task_id;
  const projectVisual = note.project ? resolveProjectVisual(note.project) : null;
  const taggedProfiles = note.note_tagged_members.map((t) => t.profile);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-l-4 border-border bg-surface p-4 shadow-sm transition-opacity",
        note.is_priority ? "border-l-priority-urgent" : "border-l-transparent",
        (pending || converted) && "opacity-70"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="line-clamp-6 whitespace-pre-wrap text-small text-text-primary">
          {renderNoteContent(note.content, taggedProfiles)}
        </p>

        {isOwner && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => togglePriority()}
              aria-label={note.is_priority ? "Quitar prioridad" : "Marcar como importante"}
              aria-pressed={note.is_priority}
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                note.is_priority
                  ? "bg-priority-urgent/10 text-priority-urgent"
                  : "text-text-muted hover:bg-surface-secondary hover:text-text-primary"
              )}
            >
              <Flame className={cn("size-3.5", note.is_priority && "fill-current")} />
            </button>

            <DropdownMenu>
            <DropdownMenuTrigger className="flex size-7 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary">
              <MoreVertical className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setAssociateOpen(true)}>
                <FolderInput className="size-3.5" />
                {note.project ? "Cambiar proyecto" : "Asociar a un proyecto"}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!note.project_id || converted}
                onClick={() => note.project && convert(note.project.name)}
              >
                <Workflow className="size-3.5" />
                Convertir en tarea
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTagOpen(true)}>
                <Tag className="size-3.5" />
                Etiquetar miembros
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => togglePriority()}>
                <Flame className="size-3.5" />
                {note.is_priority ? "Quitar prioridad" : "Marcar como importante"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={remove}>
                <Trash2 className="size-3.5" />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 text-caption text-text-muted">
        <span>{formatProjectActivity(new Date(note.created_at))}</span>

        {note.project && (
          <Link
            href={`/projects/${note.project.id}`}
            className={cn(
              "truncate rounded-full px-2 py-0.5 font-medium",
              projectVisual?.tint,
              projectVisual?.text
            )}
          >
            {note.project.name}
          </Link>
        )}

        {converted && (
          <span className="flex items-center gap-1 rounded-full bg-status-completed-bg px-2 py-0.5 font-medium text-status-completed">
            <CheckCircle2 className="size-3" />
            Convertida en tarea
          </span>
        )}

        {taggedProfiles.length > 0 && (
          <AvatarGroup className="ml-auto">
            {taggedProfiles.map((p) => (
              <Avatar key={p.id} size="sm">
                {p.avatar_url && <AvatarImage src={p.avatar_url} alt="" />}
                <AvatarFallback>
                  {(p.full_name || p.email || "?").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
        )}
      </div>

      {isOwner && (
        <>
          <AssociateProjectDialog
            note={note}
            projects={projects}
            open={associateOpen}
            onOpenChange={setAssociateOpen}
          />
          <TagMembersDialog
            noteId={note.id}
            taggedIds={note.note_tagged_members.map((t) => t.user_id)}
            profiles={profiles}
            open={tagOpen}
            onOpenChange={setTagOpen}
          />
        </>
      )}
    </div>
  );
}
