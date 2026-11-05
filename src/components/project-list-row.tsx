"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ChevronRight,
  Copy,
  MoreVertical,
  Pencil,
  Pin,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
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
import { resolveProjectVisual } from "@/lib/project-visuals";
import { deleteProject, duplicateProject, setProjectArchived, toggleProjectPin, updateProjectStatus } from "@/lib/actions/projects";
import { PROJECT_STATUS_OPTIONS, resolveStatusLabels } from "@/lib/types";
import { cn } from "cn";
import type { ProjectCardData } from "@/components/project-card";

export function ProjectListRow({ project }: { project: ProjectCardData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const { Icon, tint, text, solid } = resolveProjectVisual(project);
  const statusLabels = resolveStatusLabels(project.status_labels);
  const progress =
    project.taskCount > 0 ? Math.round((project.completedCount / project.taskCount) * 100) : 0;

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
        toast.success(`"${project.name}" ahora está en ${statusLabels[status]}.`);
      } catch {
        toast.error("No se pudo cambiar el estado.");
      }
    });
  }

  function handleDuplicate() {
    startTransition(async () => {
      try {
        await duplicateProject(project.id);
        toast.success(`Se duplicó "${project.name}".`);
      } catch {
        toast.error("No se pudo duplicar el proyecto.");
      }
    });
  }

  function handleArchive() {
    startTransition(async () => {
      try {
        await setProjectArchived(project.id, true);
        toast.success(`"${project.name}" se archivó.`);
      } catch {
        toast.error("No se pudo archivar el proyecto.");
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
      role="link"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === "Enter") go();
      }}
      className={cn(
        "group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 shadow-sm transition-all hover:border-brand/40 hover:shadow-md sm:gap-4",
        pending && "opacity-60"
      )}
    >
      <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", tint, text)}>
        <Icon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-body-strong text-text-primary">{project.name}</p>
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
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-secondary">
          <div className={cn("h-full rounded-full", solid)} style={{ width: `${progress}%` }} />
        </div>
        <span className="w-8 shrink-0 text-right text-caption text-text-muted">{progress}%</span>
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
            <DropdownMenuItem onClick={handleTogglePin}>
              <Pin className="size-3.5" />
              {project.is_pinned ? "Desanclar" : "Anclar"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDuplicate}>
              <Copy className="size-3.5" />
              Duplicar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {PROJECT_STATUS_OPTIONS.map((status) => (
              <DropdownMenuItem key={status} onClick={() => handleStatusChange(status)}>
                <StatusBadge
                  status={status}
                  label={statusLabels[status]}
                  variant="dot"
                  className="pointer-events-none"
                />
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleArchive}>
              <Archive className="size-3.5" />
              Archivar
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleDelete}>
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
