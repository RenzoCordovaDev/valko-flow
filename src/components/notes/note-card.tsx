"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FolderInput, MoreVertical, Trash2, Workflow } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AssociateProjectDialog } from "@/components/notes/associate-project-dialog";
import type { NoteWithProject, ProjectOption } from "@/components/notes/notes-list";
import { useNoteActions } from "@/hooks/use-note-actions";
import { resolveProjectVisual } from "@/lib/project-visuals";
import { formatProjectActivity } from "@/lib/format-activity";
import { cn } from "cn";

export function NoteCard({
  note,
  projects,
}: {
  note: NoteWithProject;
  projects: ProjectOption[];
}) {
  const { pending, convert, remove } = useNoteActions(note);
  const [associateOpen, setAssociateOpen] = useState(false);
  const converted = !!note.converted_task_id;
  const projectVisual = note.project ? resolveProjectVisual(note.project) : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-opacity",
        (pending || converted) && "opacity-70"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="line-clamp-6 whitespace-pre-wrap text-small text-text-primary">
          {note.content}
        </p>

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
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={remove}>
              <Trash2 className="size-3.5" />
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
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
      </div>

      <AssociateProjectDialog
        note={note}
        projects={projects}
        open={associateOpen}
        onOpenChange={setAssociateOpen}
      />
    </div>
  );
}
