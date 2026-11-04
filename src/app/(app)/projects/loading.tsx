import { Skeleton } from "@/components/ui/skeleton";
import { NewProjectDialog } from "@/components/new-project-dialog";

export default function ProjectsLoading() {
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
