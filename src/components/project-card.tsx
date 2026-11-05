"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronRight,
  MoreVertical,
  Pencil,
  Pin,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditProjectDialog } from "@/components/edit-project-dialog";
import { resolveProjectVisual } from "@/lib/project-visuals";
import { deleteProject, toggleProjectPin, updateProjectStatus } from "@/lib/actions/projects";
import { PROJECT_STATUS_OPTIONS, STATUS_LABELS, type Project } from "@/lib/types";
import { cn } from "cn";

export interface ProjectCardData extends Project {
  taskCount: number;
  memberCount: number;
}

export function ProjectCard({
  project,
  dragRef,
  dragStyle,
  dragHandleProps,
  isDragging,
}: {
  project: ProjectCardData;
  dragRef?: (node: HTMLElement | null) => void;
  dragStyle?: React.CSSProperties;
  dragHandleProps?: Record<string, unknown>;
  isDragging?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const { Icon, bg } = resolveProjectVisual(project);

  function go() {
    router.push(`/projects/${project.id}`);
  }

  function handleTogglePin(e: React.MouseEvent) {
    e.stopPropagation();
    startTransition(async () => {
      try {
        await toggleProjectPin(project.id, !project.is_pinned);
      } catch {
        toast.error("No se pudo actualizar el anclado.");
      }
    });
  }

  function handleStatusChange(status: (typeof PROJECT_STATUS_OPTIONS)[number]) {
    startTransition(async () => {
      try {
        await updateProjectStatus(project.id, status);
        toast.success(`"${project.name}" ahora está en ${STATUS_LABELS[status]}.`);
      } catch {
        toast.error("No se pudo cambiar el estado.");
      }
    });
  }

  function handleDelete() {
    if (!confirm(`¿Eliminar "${project.name}"? Esta acción no se puede deshacer.`)) return;
    startTransition(async () => {
      try {
        await deleteProject(project.id);
        toast.success("Proyecto eliminado.");
      } catch {
        toast.error("No se pudo eliminar el proyecto.");
      }
    });
  }

  return (
    <div
      ref={dragRef}
      style={dragStyle}
      role="link"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === "Enter") go();
      }}
      className={cn(
        "group relative flex cursor-pointer flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md",
        isDragging && "z-10 scale-[1.03] rotate-1 opacity-80 shadow-2xl",
        pending && "opacity-60"
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -bottom-12 -right-12 size-40 rounded-full opacity-[0.12] blur-2xl",
          bg
        )}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl text-white",
              bg
            )}
          >
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-body-strong text-text-primary">{project.name}</p>
            <p className="truncate text-small text-text-muted">
              {project.description || "Sin descripción"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleTogglePin}
            aria-label={project.is_pinned ? "Desanclar proyecto" : "Anclar proyecto"}
            aria-pressed={project.is_pinned}
            className={cn(
              "rounded-md p-1 transition-colors hover:bg-surface-secondary",
              project.is_pinned ? "text-brand" : "text-text-muted hover:text-text-primary"
            )}
          >
            <Pin className={cn("size-3.5", project.is_pinned && "fill-current")} />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="rounded-md p-1 text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary"
              aria-label="Opciones del proyecto"
            >
              <MoreVertical className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="size-3.5" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {PROJECT_STATUS_OPTIONS.map((status) => (
                <DropdownMenuItem key={status} onClick={() => handleStatusChange(status)}>
                  <StatusBadge status={status} className="pointer-events-none" />
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleDelete}>
                <Trash2 className="size-3.5" />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {dragHandleProps && (
            <button
              type="button"
              {...dragHandleProps}
              onClick={(e) => e.stopPropagation()}
              aria-label="Arrastrar para reordenar"
              className="cursor-grab touch-none rounded-md p-1 text-text-muted opacity-0 transition-opacity hover:bg-surface-secondary group-hover:opacity-100 active:cursor-grabbing"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="5" cy="3" r="1.3" fill="currentColor" />
                <circle cx="11" cy="3" r="1.3" fill="currentColor" />
                <circle cx="5" cy="8" r="1.3" fill="currentColor" />
                <circle cx="11" cy="8" r="1.3" fill="currentColor" />
                <circle cx="5" cy="13" r="1.3" fill="currentColor" />
                <circle cx="11" cy="13" r="1.3" fill="currentColor" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="relative flex items-center justify-between">
        <StatusBadge status={project.status} />
      </div>

      <div className="relative mt-auto flex items-center justify-between pt-1">
        <div className="flex items-center gap-3 text-caption text-text-muted">
          <span className="flex items-center gap-1">
            <CalendarDays className="size-3.5" />
            {project.taskCount} {project.taskCount === 1 ? "tarea" : "tareas"}
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3.5" />
            {project.memberCount} {project.memberCount === 1 ? "miembro" : "miembros"}
          </span>
        </div>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary transition-colors group-hover:border-brand group-hover:text-brand">
          <ChevronRight className="size-3.5" />
        </span>
      </div>

      <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}

// El ícono, el nombre, la descripción, el estado y las métricas son datos
// del proyecto (aún no se conocen); el botón circular de la esquina es
// navegación fija, así que se renderiza real desde el primer frame.
export function ProjectCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="size-11 shrink-0 rounded-xl" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </div>

      <Skeleton className="h-[22px] w-20 rounded-full" />

      <div className="mt-auto flex items-center justify-between pt-1">
        <div className="flex items-center gap-3">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-16" />
        </div>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary">
          <ChevronRight className="size-3.5" />
        </span>
      </div>
    </div>
  );
}
