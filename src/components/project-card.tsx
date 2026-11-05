"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  Archive,
  ArrowRight,
  Clock,
  Copy,
  MoreVertical,
  Pencil,
  Pin,
  Trash2,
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
import {
  deleteProject,
  duplicateProject,
  setProjectArchived,
  toggleProjectPin,
  updateProjectStatus,
} from "@/lib/actions/projects";
import {
  PROJECT_STATUS_OPTIONS,
  TASK_STATUSES,
  resolveStatusLabels,
  type Project,
  type TaskStatus,
} from "@/lib/types";
import { cn } from "cn";

export interface ProjectCardData extends Project {
  taskCount: number;
  pendingCount: number;
  completedCount: number;
  memberCount: number;
  lastActivityAt: string;
  statusCounts: Record<TaskStatus, number>;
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
  const { Icon, tint, text, solid } = resolveProjectVisual(project);
  const progress =
    project.taskCount > 0 ? Math.round((project.completedCount / project.taskCount) * 100) : 0;
  const statusLabels = resolveStatusLabels(project.status_labels);

  // "Hace X minutos" depende del instante exacto en que se calcula: en el
  // servidor y en el cliente difiere y produce un mismatch de hidratación.
  // Se muestra una fecha fija (igual en ambos) hasta montar, y recién ahí
  // se cambia a la versión relativa.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- necesario para evitar el mismatch de hidratación
    setMounted(true);
  }, []);
  const lastActivityDate = new Date(project.lastActivityAt);
  const activityLabel = mounted
    ? formatDistanceToNow(lastActivityDate, { locale: es, addSuffix: true })
    : lastActivityDate.toLocaleDateString("es", { day: "2-digit", month: "short" });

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
      ref={dragRef}
      style={dragStyle}
      {...dragHandleProps}
      role="link"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === "Enter") go();
      }}
      className={cn(
        "group flex h-full cursor-pointer flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md",
        isDragging && "z-10 scale-[1.03] rotate-1 opacity-80 shadow-2xl",
        pending && "opacity-60"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", tint, text)}>
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-h3 text-text-primary">{project.name}</p>
            <p className="line-clamp-2 text-small text-text-muted">
              {project.description || "Sin descripción"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={project.status} label={statusLabels[project.status]} variant="dot" />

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
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-caption text-text-muted">
          <span>Progreso del proyecto</span>
          <span className="font-medium text-text-secondary">{progress}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
          <div
            className={cn("h-full rounded-full transition-all", solid)}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <div className="flex flex-col items-start gap-0.5">
          <span className="text-h3 text-text-primary">{project.taskCount}</span>
          <span className="text-caption text-text-muted">Tareas</span>
        </div>
        <div className="flex flex-col items-start gap-0.5">
          <span className="text-h3 text-text-primary">{project.memberCount}</span>
          <span className="text-caption text-text-muted">Miembros</span>
        </div>
        <div className="flex flex-col items-start gap-0.5">
          <span className="text-h3 text-text-primary">{project.pendingCount}</span>
          <span className="text-caption text-text-muted">Pendientes</span>
        </div>
      </div>

      {project.taskCount > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-3">
          {TASK_STATUSES.map((status) => {
            const count = project.statusCounts[status];
            if (!count) return null;
            return (
              <span key={status} className="flex items-center gap-1.5 text-caption text-text-muted">
                <StatusBadge status={status} label={statusLabels[status]} variant="dot" />
                <span className="font-medium text-text-secondary">{count}</span>
              </span>
            );
          })}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-caption text-text-muted">
        <span className="flex items-center gap-1">
          <Clock className="size-3.5" />
          {mounted ? `Actualizado ${activityLabel}` : `Actualizado el ${activityLabel}`}
        </span>
        <span className="flex items-center gap-1 font-medium text-brand">
          Abrir proyecto
          <ArrowRight className="size-3.5" />
        </span>
      </div>

      <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}

// El ícono, el nombre, la descripción, el estado y las métricas son datos
// del proyecto (aún no se conocen); el link de apertura es navegación
// fija, así que se renderiza real desde el primer frame.
export function ProjectCardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="size-11 shrink-0 rounded-xl" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Skeleton className="size-1.5 rounded-full" />
          <Skeleton className="h-3 w-14" />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <div className="flex flex-col items-start gap-1">
          <Skeleton className="h-5 w-6" />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="flex flex-col items-start gap-1">
          <Skeleton className="h-5 w-6" />
          <Skeleton className="h-3 w-14" />
        </div>
        <div className="flex flex-col items-start gap-1">
          <Skeleton className="h-5 w-6" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
        <Skeleton className="h-3 w-28" />
        <span className="text-caption font-medium text-text-muted">Abrir proyecto →</span>
      </div>
    </div>
  );
}
