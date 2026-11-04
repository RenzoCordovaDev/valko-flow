import { cn } from "cn";
import { STATUS_LABELS, type TaskStatus } from "@/lib/types";

const STATUS_CLASSES: Record<TaskStatus, string> = {
  new: "bg-status-new-bg border-status-new-border text-status-new-text",
  in_progress:
    "bg-status-progress-bg border-status-progress-border text-status-progress-text",
  blocked:
    "bg-status-blocked-bg border-status-blocked-border text-status-blocked-text",
  completed:
    "bg-status-completed-bg border-status-completed-border text-status-completed-text",
  discarded:
    "bg-status-discarded-bg border-status-discarded-border text-status-discarded-text",
};

export function StatusBadge({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STATUS_CLASSES[status],
        className
      )}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: "currentColor" }}
        aria-hidden="true"
      />
      {STATUS_LABELS[status]}
    </span>
  );
}
