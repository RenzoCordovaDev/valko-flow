import { cn } from "cn";
import { CRITICALITY_LABELS, type TaskCriticality } from "@/lib/types";

// Reutiliza la misma escala de 4 niveles de color que PriorityBadge (ambas
// son severidades baja/media/alta/crítica): evita inventar una segunda
// paleta para un concepto equivalente.
export const CRITICALITY_CLASSES: Record<TaskCriticality, string> = {
  low: "bg-priority-low/10 border-priority-low/30 text-priority-low",
  medium: "bg-priority-medium/10 border-priority-medium/30 text-priority-medium",
  high: "bg-priority-high/10 border-priority-high/30 text-priority-high",
  critical: "bg-priority-urgent/10 border-priority-urgent/30 text-priority-urgent",
};

// Solo el color del punto (sin fondo ni borde), para contextos donde el
// valor se lee junto a otros como texto plano con un punto de referencia.
export const CRITICALITY_DOT_CLASSES: Record<TaskCriticality, string> = {
  low: "bg-priority-low",
  medium: "bg-priority-medium",
  high: "bg-priority-high",
  critical: "bg-priority-urgent",
};

export function CriticalityBadge({
  criticality,
  className,
}: {
  criticality: TaskCriticality;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        CRITICALITY_CLASSES[criticality],
        className
      )}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: "currentColor" }}
        aria-hidden="true"
      />
      {CRITICALITY_LABELS[criticality]}
    </span>
  );
}
