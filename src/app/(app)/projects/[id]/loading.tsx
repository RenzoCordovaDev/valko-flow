import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { TASK_STATUSES } from "@/lib/types";

export default function ProjectDetailLoading() {
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-1 border-b border-border bg-surface px-6 py-5 sm:px-8">
        <Link
          href="/projects"
          className="flex w-fit items-center gap-1.5 text-small text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Proyectos
        </Link>
        {/* El nombre y la descripción son datos del proyecto: aún no se conocen */}
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="flex flex-col gap-5 p-6 sm:p-8">
        <Tabs defaultValue="kanban">
          <div className="flex items-center justify-between gap-4">
            <TabsList>
              <TabsTrigger value="kanban">Kanban</TabsTrigger>
              <TabsTrigger value="table">Tabla</TabsTrigger>
            </TabsList>
            <Button disabled>
              <Plus className="size-4" />
              Nueva tarea
            </Button>
          </div>
        </Tabs>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TASK_STATUSES.map((status, i) => (
            <div key={status} className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-0.5">
                <StatusBadge status={status} />
                {/* El conteo de tareas por estado sí es dato dinámico */}
                <Skeleton className="h-3 w-4" />
              </div>
              <div className="flex flex-col gap-2.5 rounded-xl bg-surface-secondary p-2.5">
                <Skeleton className="h-20 w-full rounded-lg" />
                {i % 2 === 0 && <Skeleton className="h-20 w-full rounded-lg" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
