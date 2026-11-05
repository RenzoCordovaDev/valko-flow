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

const STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  new: "bg-status-new-text",
  in_progress: "bg-status-progress-text",
  blocked: "bg-status-blocked-text",
  completed: "bg-status-completed-text",
  discarded: "bg-status-discarded-text",
};

export function StatusBadge({
  status,
  label,
  variant = "pill",
  className,
}: {
  status: TaskStatus;
  // Texto a mostrar; por defecto el de STATUS_LABELS. Se expone para que
  // un proyecto con etapas renombradas pueda pasar su propio texto.
  label?: string;
  // "pill": fondo y borde de color (tablero de tareas). "dot": solo un
  // punto de color, para vistas con muchos badges juntos (tarjetas de
  // proyecto, menús) donde el fondo de color satura la lectura.
  variant?: "pill" | "dot";
  className?: string;
}) {
  const text = label || STATUS_LABELS[status];

  if (variant === "dot") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary", className)}>
        <span
          className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT_CLASSES[status])}
          aria-hidden="true"
        />
        {text}
      </span>
    );
  }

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
      {text}
    </span>
  );
}
