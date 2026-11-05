"use client";

import { useTransition } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PriorityBadge } from "@/components/priority-badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteTask } from "@/lib/actions/tasks";
import type { TaskStatus, TaskWithRelations } from "@/lib/types";
import { cn } from "cn";

const STATUS_ACCENT: Record<TaskStatus, string> = {
  new: "border-l-status-new",
  in_progress: "border-l-status-progress",
  blocked: "border-l-status-blocked",
  completed: "border-l-status-completed",
  discarded: "border-l-status-discarded",
};

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value + "T00:00:00").toLocaleDateString("es", {
    day: "2-digit",
    month: "short",
  });
}

export function TaskCard({
  task,
  projectId,
  onClick,
}: {
  task: TaskWithRelations;
  projectId: string;
  onClick: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });

  const dueLabel = formatDate(task.due_date);
  const isOverdue =
    task.due_date &&
    task.status !== "completed" &&
    task.status !== "discarded" &&
    new Date(task.due_date) < new Date(new Date().toDateString());

  function handleDelete() {
    if (!confirm(`¿Eliminar "${task.title}"? Esta acción no se puede deshacer.`)) return;
    startTransition(async () => {
      try {
        await deleteTask(task.id, projectId);
        toast.success("Tarea eliminada.");
      } catch {
        toast.error("No se pudo eliminar la tarea.");
      }
    });
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      {...attributes}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onClick();
      }}
      className={cn(
        "group flex w-full flex-col gap-2.5 rounded-lg border border-l-4 border-border bg-surface p-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md",
        STATUS_ACCENT[task.status],
        isDragging && "z-10 rotate-2 opacity-60 shadow-xl",
        pending && "pointer-events-none opacity-50"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-body-strong text-text-primary">{task.title}</p>
        <DropdownMenu>
          <DropdownMenuTrigger
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="-m-1 shrink-0 rounded-md p-1 text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary"
            aria-label="Acciones de la tarea"
          >
            <MoreVertical className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onClick={onClick}>
              <Pencil className="size-3.5" />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleDelete}>
              <Trash2 className="size-3.5" />
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <PriorityBadge priority={task.priority} />
        {dueLabel && (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-caption text-text-muted",
              isOverdue && "text-priority-urgent"
            )}
          >
            <Calendar className="size-3" />
            {dueLabel}
          </span>
        )}
      </div>
      {task.assignee && (
        <div className="flex items-center gap-1.5">
          <span className="flex size-5 items-center justify-center rounded-full bg-brand-subtle text-[10px] font-semibold text-brand-pressed">
            {(task.assignee.full_name || task.assignee.email || "?")
              .charAt(0)
              .toUpperCase()}
          </span>
          <span className="text-caption text-text-muted">
            {task.assignee.full_name || task.assignee.email}
          </span>
        </div>
      )}
    </div>
  );
}

// Misma forma que TaskCard: así el placeholder anuncia qué va a aparecer
// (título, badge de prioridad + fecha, responsable) en vez de un bloque genérico.
// El estado sí se conoce de antemano (es la columna en la que se renderiza),
// por eso el acento de color no se trata como dato dinámico.
export function TaskCardSkeleton({ status }: { status?: TaskStatus }) {
  return (
    <div
      className={cn(
        "flex w-full flex-col gap-2.5 rounded-lg border border-l-4 border-border bg-surface p-3.5",
        status && STATUS_ACCENT[status]
      )}
    >
      <Skeleton className="h-4 w-4/5" />
      <div className="flex items-center gap-2">
        <Skeleton className="h-[18px] w-16 rounded-full" />
        <Skeleton className="h-3 w-10" />
      </div>
      <div className="flex items-center gap-1.5">
        <Skeleton className="size-5 rounded-full" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}
