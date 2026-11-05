import { createClient } from "@/lib/supabase/server";
import { ProjectsGrid } from "@/components/projects-grid";
import type { ProjectCardData } from "@/components/project-card";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select(
      "id, name, description, icon, color, is_pinned, position, status, created_by, created_at, updated_at, tasks(assignee_id)"
    )
    .order("is_pinned", { ascending: false })
    .order("position", { ascending: true });

  const projectCards: ProjectCardData[] = (projects ?? []).map((project) => {
    const { tasks, ...rest } = project;
    const taskRows = (tasks ?? []) as { assignee_id: string | null }[];
    return {
      ...rest,
      taskCount: taskRows.length,
      memberCount: new Set(taskRows.map((t) => t.assignee_id).filter(Boolean)).size,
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
