import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, description, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-6 p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-text-primary">Proyectos</h1>
          <p className="text-body text-text-secondary">
            Gestiona el flujo de tareas de cada proyecto.
          </p>
        </div>
        <NewProjectDialog />
      </div>

      {!projects?.length ? (
        <Card className="bg-surface">
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-body-strong text-text-primary">Aún no hay proyectos</p>
            <p className="text-body text-text-secondary">
              Crea tu primer proyecto para empezar a registrar tareas.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="h-full bg-surface transition-colors hover:border-border-strong">
                <CardHeader>
                  <CardTitle className="text-h3">{project.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-3 text-body text-text-secondary">
                    {project.description || "Sin descripción"}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
