import type { TaskStatus } from "@/lib/types";

// Fuente única del color "sólido" de cada estado: lo usan el punto del
// StatusBadge y los segmentos de la barra de distribución de la tarjeta
// de proyecto, para que ambos se vean consistentes entre sí.
export const STATUS_ACCENT_BG: Record<TaskStatus, string> = {
  new: "bg-status-new-text",
  in_progress: "bg-status-progress-text",
  blocked: "bg-status-blocked-text",
  completed: "bg-status-completed-text",
  discarded: "bg-status-discarded-text",
};
