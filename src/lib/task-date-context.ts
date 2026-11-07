import type { TaskStatus } from "@/lib/types";

export type DateChipTone = "danger" | "warning" | "info" | "muted";

export interface DateContextChip {
  label: string;
  tone: DateChipTone;
}

function parseDateOnly(value: string) {
  return new Date(value + "T00:00:00");
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(target: Date, from: Date) {
  return Math.round((startOfDay(target).getTime() - startOfDay(from).getTime()) / 86_400_000);
}

// Deriva chips contextuales (vencida / vence hoy / empieza mañana / sin
// compromiso) a partir de las fechas ya existentes de la tarea. No agrega
// campos nuevos ni cambia las reglas de negocio: solo lee y compara contra
// la fecha actual.
export function getTaskDateChips(task: {
  status: TaskStatus;
  start_date: string | null;
  due_date: string | null;
  commitment_date: string | null;
}): DateContextChip[] {
  const chips: DateContextChip[] = [];
  const today = new Date();
  const isClosed = task.status === "completed" || task.status === "discarded";

  if (task.due_date && !isClosed) {
    const diff = daysBetween(parseDateOnly(task.due_date), today);
    if (diff < 0) {
      const days = Math.abs(diff);
      chips.push({ label: `Vencida hace ${days} ${days === 1 ? "día" : "días"}`, tone: "danger" });
    } else if (diff === 0) {
      chips.push({ label: "Vence hoy", tone: "warning" });
    }
  }

  if (task.start_date && !isClosed) {
    const diff = daysBetween(parseDateOnly(task.start_date), today);
    if (diff === 1) chips.push({ label: "Empieza mañana", tone: "info" });
  }

  if (!task.commitment_date) {
    chips.push({ label: "Sin fecha de compromiso", tone: "muted" });
  }

  return chips;
}

export function formatTaskDate(value: string | null) {
  if (!value) return "Sin definir";
  return parseDateOnly(value).toLocaleDateString("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
