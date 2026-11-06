"use client";

import { useState } from "react";
import {
  Archive,
  ChevronRight,
  Copy,
  Flame,
  MoreVertical,
  Pencil,
  Pin,
  Trash2,
  Users,
} from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditProjectDialog } from "@/components/edit-project-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectActions } from "@/hooks/use-project-actions";
import { resolveProjectVisual } from "@/lib/project-visuals";
import { PROJECT_STATUS_OPTIONS } from "@/lib/types";
import { cn } from "cn";
import type { ProjectCardData } from "@/components/project-card";

export function ProjectListRow({ project }: { project: ProjectCardData }) {
  const {
    pending,
    statusLabels,
    go,
    togglePin,
    togglePriority,
    changeStatus,
    duplicate,
    archive,
    remove,
  } = useProjectActions(project);
  const [editOpen, setEditOpen] = useState(false);
  const { Icon, tint, text } = resolveProjectVisual(project);

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => go()}
      onKeyDown={(e) => {
        if (e.key === "Enter") go();
      }}
      className={cn(
        "group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 shadow-sm transition-all duration-200 motion-reduce:transition-none hover:border-brand/40 hover:shadow-md sm:gap-4",
        pending && "opacity-60"
      )}
    >
      <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", tint, text)}>
        <Icon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-body-strong text-text-primary">
          {project.is_priority && (
            <Flame className="size-3.5 shrink-0 fill-current text-priority-urgent" />
          )}
          <span className="truncate">{project.name}</span>
        </p>
        <p className="hidden truncate text-caption text-text-muted sm:block">
          {project.description || "Sin descripción"}
        </p>
      </div>

      <StatusBadge
        status={project.status}
        label={statusLabels[project.status]}
        variant="dot"
        className="hidden shrink-0 md:flex"
      />

      <div className="hidden w-24 shrink-0 items-center gap-2 lg:flex">
        <div
          role="progressbar"
          aria-label="Progreso del proyecto"
          aria-valuenow={project.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-secondary"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${project.progress}%` }}
          />
        </div>
        <span className="w-8 shrink-0 text-right text-caption text-text-muted">
          {project.progress}%
        </span>
      </div>

      <span className="hidden shrink-0 items-center gap-1 text-caption text-text-muted sm:flex">
        <Users className="size-3.5" />
        {project.memberCount}
      </span>

      <span className="hidden w-16 shrink-0 text-caption text-text-muted md:block">
        {project.taskCount} {project.taskCount === 1 ? "tarea" : "tareas"}
      </span>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={togglePin}
          aria-label={project.is_pinned ? "Desanclar proyecto" : "Anclar proyecto"}
          aria-pressed={project.is_pinned}
          className={cn(
            "flex size-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50",
            project.is_pinned
              ? "bg-brand-subtle text-brand"
              : "text-text-muted hover:bg-surface-secondary hover:text-text-primary"
          )}
        >
          <Pin className={cn("size-3.5", project.is_pinned && "fill-current")} />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
            aria-label="Opciones del proyecto"
          >
            <MoreVertical className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="size-3.5" />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => togglePin()}>
              <Pin className="size-3.5" />
              {project.is_pinned ? "Desanclar" : "Anclar"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => togglePriority()}>
              <Flame className="size-3.5" />
              {project.is_priority ? "Quitar foco principal" : "Marcar como foco principal"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={duplicate}>
              <Copy className="size-3.5" />
              Duplicar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {PROJECT_STATUS_OPTIONS.map((status) => (
              <DropdownMenuItem key={status} onClick={() => changeStatus(status)}>
                <StatusBadge
                  status={status}
                  label={statusLabels[status]}
                  variant="dot"
                  className="pointer-events-none"
                />
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={archive}>
              <Archive className="size-3.5" />
              Archivar
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={remove}>
              <Trash2 className="size-3.5" />
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ChevronRight className="size-4 text-text-muted transition-colors group-hover:text-brand" />
      </div>

      <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}

export function ProjectListRowSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 sm:gap-4">
      <Skeleton className="size-9 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <Skeleton className="h-4 w-32" />
      </div>
      <Skeleton className="hidden h-3 w-16 shrink-0 md:block" />
      <Skeleton className="hidden h-3 w-10 shrink-0 sm:block" />
    </div>
  );
}
