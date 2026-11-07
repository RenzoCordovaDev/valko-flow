import { cn } from "cn";
import { PRIORITY_LABELS, type TaskPriority } from "@/lib/types";

export const PRIORITY_CLASSES: Record<TaskPriority, string> = {
  low: "bg-priority-low/10 border-priority-low/30 text-priority-low",
  medium: "bg-priority-medium/10 border-priority-medium/30 text-priority-medium",
  high: "bg-priority-high/10 border-priority-high/30 text-priority-high",
  urgent: "bg-priority-urgent/10 border-priority-urgent/30 text-priority-urgent",
};

// Solo el color del punto (sin fondo ni borde), para contextos donde el
// valor se lee junto a otros como texto plano con un punto de referencia.
export const PRIORITY_DOT_CLASSES: Record<TaskPriority, string> = {
  low: "bg-priority-low",
  medium: "bg-priority-medium",
  high: "bg-priority-high",
  urgent: "bg-priority-urgent",
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        PRIORITY_CLASSES[priority],
        className
      )}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: "currentColor" }}
        aria-hidden="true"
      />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
