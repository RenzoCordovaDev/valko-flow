import type { ProjectCardData } from "@/components/project-card";
import { CLOSED_TASK_STATUSES, type StatusLabels, type TaskStatus } from "@/lib/types";

interface RawProjectRow {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  is_pinned: boolean;
  is_priority: boolean;
  is_archived: boolean;
  position: number;
  status: TaskStatus;
  status_labels: unknown;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  tasks?: { status: TaskStatus; assignee_id: string | null; updated_at: string }[] | null;
  project_members?: { user_id: string }[] | null;
}

// Calcula los datos derivados de una tarjeta de proyecto (progreso,
// conteos, última actividad) a partir de la fila cruda de Supabase.
// Centralizado acá porque tanto /projects como /home necesitan la misma
// fórmula de progreso y no deben poder desincronizarse.
export function buildProjectCardData(project: RawProjectRow): ProjectCardData {
  const { tasks, project_members, status_labels, ...rest } = project;
  const taskRows = tasks ?? [];
  const memberRows = project_members ?? [];

  const lastTaskActivity = taskRows.reduce(
    (latest, t) => (t.updated_at > latest ? t.updated_at : latest),
    project.updated_at
  );

  const completedCount = taskRows.filter((t) => t.status === "completed").length;
  const discardedCount = taskRows.filter((t) => t.status === "discarded").length;
  // Progreso = finalizadas / elegibles, donde elegibles excluye las
  // descartadas (no cuentan ni a favor ni en contra del avance).
  const eligibleCount = taskRows.length - discardedCount;
  const progress = eligibleCount > 0 ? Math.round((completedCount / eligibleCount) * 100) : 0;

  return {
    ...rest,
    status_labels: (status_labels ?? {}) as StatusLabels,
    taskCount: taskRows.length,
    pendingCount: taskRows.filter((t) => !CLOSED_TASK_STATUSES.includes(t.status)).length,
    completedCount,
    memberCount: memberRows.length,
    lastActivityAt: lastTaskActivity,
    progress,
  };
}
