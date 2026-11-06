import { createClient } from "@/lib/supabase/server";
import { ProjectsGrid } from "@/components/projects-grid";
import { buildProjectCardData } from "@/lib/project-card-data";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select(
      "id, name, description, icon, color, is_pinned, is_priority, is_archived, position, status, status_labels, created_by, created_at, updated_at, tasks(status, assignee_id, updated_at), project_members(user_id)"
    )
    .eq("is_archived", false)
    .order("is_pinned", { ascending: false })
    .order("position", { ascending: true });

  const projectCards = (projects ?? []).map(buildProjectCardData);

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
