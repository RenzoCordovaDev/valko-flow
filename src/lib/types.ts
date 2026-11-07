export const TASK_STATUSES = [
  "new",
  "in_progress",
  "blocked",
  "completed",
  "discarded",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_CRITICALITIES = ["low", "medium", "high", "critical"] as const;

export type TaskCriticality = (typeof TASK_CRITICALITIES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  new: "Nuevo",
  in_progress: "En proceso",
  blocked: "Bloqueado",
  completed: "Finalizado",
  discarded: "Descartado",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  urgent: "Urgente",
};

export const CRITICALITY_LABELS: Record<TaskCriticality, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  critical: "Crítica",
};

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
}

// Etiquetas de estado personalizadas por proyecto: solo renombra el texto
// de las 5 etapas fijas (no agrega/quita/reordena etapas). Las claves
// ausentes caen al texto por defecto de STATUS_LABELS.
export type StatusLabels = Partial<Record<TaskStatus, string>>;

export interface Project {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  is_pinned: boolean;
  is_archived: boolean;
  position: number;
  status: TaskStatus;
  status_labels: StatusLabels;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export function resolveStatusLabel(
  labels: StatusLabels | null | undefined,
  status: TaskStatus
): string {
  const custom = labels?.[status]?.trim();
  return custom || STATUS_LABELS[status];
}

export function resolveStatusLabels(labels: StatusLabels | null | undefined): Record<TaskStatus, string> {
  return {
    new: resolveStatusLabel(labels, "new"),
    in_progress: resolveStatusLabel(labels, "in_progress"),
    blocked: resolveStatusLabel(labels, "blocked"),
    completed: resolveStatusLabel(labels, "completed"),
    discarded: resolveStatusLabel(labels, "discarded"),
  };
}

// Estados que se pueden asignar manualmente a un proyecto desde su menú de
// opciones (se deja fuera "discarded": no se pidió para proyectos).
export const PROJECT_STATUS_OPTIONS: TaskStatus[] = [
  "new",
  "in_progress",
  "blocked",
  "completed",
];

// Estados "cerrados" de una tarea: no cuentan como pendiente en las
// tarjetas de proyecto. Se referencia por el valor del enum, no por su
// etiqueta, para seguir funcionando si las etiquetas llegan a
// personalizarse por proyecto más adelante.
export const CLOSED_TASK_STATUSES: TaskStatus[] = ["completed", "discarded"];

export interface ProjectLink {
  id: string;
  project_id: string;
  url: string;
  label: string | null;
}

export interface ProjectAttachment {
  id: string;
  project_id: string;
  storage_path: string;
  label: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ProjectMember {
  project_id: string;
  user_id: string;
  role: string;
  joined_at: string;
}

// Miembro etiquetado en una tarea o una nota ("watcher"/comparte
// visibilidad, no autoría): misma forma para task_tagged_members y
// note_tagged_members.
export interface TaggedMember {
  user_id: string;
  tagged_by: string | null;
  tagged_at: string;
}

export interface TaskLink {
  id: string;
  task_id: string;
  url: string;
  label: string | null;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  criticality: TaskCriticality;
  assignee_id: string | null;
  author_id: string | null;
  start_date: string | null;
  due_date: string | null;
  commitment_date: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskWithRelations extends Task {
  assignee: Profile | null;
  author: Profile | null;
  task_links: TaskLink[];
  task_tagged_members: (TaggedMember & { profile: Profile })[];
  task_checklist_items: ChecklistItem[];
}

export interface ChecklistItem {
  id: string;
  task_id: string;
  content: string;
  is_done: boolean;
  created_at: string;
}

// Nota rápida: captura de texto libre, privada de quien la crea. Nace
// aislada (project_id null) y opcionalmente se asocia a un proyecto y/o
// se convierte en una tarea (converted_task_id), sin perder el original.
export interface Note {
  id: string;
  content: string;
  project_id: string | null;
  converted_task_id: string | null;
  is_priority: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string | null;
  content: string;
  created_at: string;
}

export interface TaskHistoryEntry {
  id: string;
  task_id: string;
  changed_by: string | null;
  field_changed: string;
  old_value: string | null;
  new_value: string | null;
  changed_at: string;
}
