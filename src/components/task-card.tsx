import { Calendar } from "lucide-react";
import { PriorityBadge } from "@/components/priority-badge";
import type { TaskWithRelations } from "@/lib/types";
import { cn } from "cn";

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value + "T00:00:00").toLocaleDateString("es", {
    day: "2-digit",
    month: "short",
  });
}

export function TaskCard({
  task,
  onClick,
}: {
  task: TaskWithRelations;
  onClick: () => void;
}) {
  const dueLabel = formatDate(task.due_date);
  const isOverdue =
    task.due_date &&
    task.status !== "completed" &&
    task.status !== "discarded" &&
    new Date(task.due_date) < new Date(new Date().toDateString());

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full flex-col gap-2.5 rounded-lg border border-border bg-surface p-3.5 text-left transition-colors hover:border-border-strong"
    >
      <p className="text-body-strong text-text-primary">{task.title}</p>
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
    </button>
  );
}
