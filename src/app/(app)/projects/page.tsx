import { createClient } from "@/lib/supabase/server";
import { ProjectsGrid } from "@/components/projects-grid";
import type { ProjectCardData } from "@/components/project-card";
import { CLOSED_TASK_STATUSES, type TaskStatus } from "@/lib/types";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select(
      "id, name, description, icon, color, is_pinned, is_archived, position, status, created_by, created_at, updated_at, tasks(status, assignee_id, updated_at)"
    )
    .eq("is_archived", false)
    .order("is_pinned", { ascending: false })
    .order("position", { ascending: true });

  const projectCards: ProjectCardData[] = (projects ?? []).map((project) => {
    const { tasks, ...rest } = project;
    const taskRows = (tasks ?? []) as {
      status: TaskStatus;
      assignee_id: string | null;
      updated_at: string;
    }[];

    const lastTaskActivity = taskRows.reduce(
      (latest, t) => (t.updated_at > latest ? t.updated_at : latest),
      project.updated_at
    );

    return {
      ...rest,
      taskCount: taskRows.length,
      pendingCount: taskRows.filter((t) => !CLOSED_TASK_STATUSES.includes(t.status)).length,
      completedCount: taskRows.filter((t) => t.status === "completed").length,
      memberCount: new Set(taskRows.map((t) => t.assignee_id).filter(Boolean)).size,
      lastActivityAt: lastTaskActivity,
    };
  });

  return (
    <div className="flex flex-col gap-6 p-6 sm:p-8">
      <div>
        <h1 className="text-h1 text-text-primary">Proyectos</h1>
        <p className="text-body text-text-secondary">
          Gestiona el flujo de tareas de cada proyecto.
        </p>
      </div>

      <ProjectsGrid projects={projectCards} />
    </div>
  );
}
