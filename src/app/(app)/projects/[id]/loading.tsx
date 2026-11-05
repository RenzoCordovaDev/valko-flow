import Link from "next/link";
import { ArrowLeft, LayoutGrid, Plus, Search, Table2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { TaskCardSkeleton } from "@/components/task-card";
import { TASK_STATUSES, type TaskStatus } from "@/lib/types";

// Cuántas tarjetas fantasma mostrar por columna: varía para que las
// columnas no se vean todas idénticas, nunca representa un conteo real.
const PLACEHOLDER_CARDS_BY_COLUMN = [2, 1, 3, 1, 2];

const COLUMN_TINT: Record<TaskStatus, string> = {
  new: "bg-status-new-bg/60 ring-status-new-border",
  in_progress: "bg-status-progress-bg/60 ring-status-progress-border",
  blocked: "bg-status-blocked-bg/60 ring-status-blocked-border",
  completed: "bg-status-completed-bg/60 ring-status-completed-border",
  discarded: "bg-status-discarded-bg/60 ring-status-discarded-border",
};

export default function ProjectDetailLoading() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-col gap-1 px-6 pb-2 sm:px-8">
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

      <div className="flex h-full min-h-0 flex-col gap-5 p-6 sm:p-8">
        <Tabs defaultValue="kanban" className="lg:min-h-0 lg:flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList className="h-11 gap-1 rounded-full border border-border bg-surface/80 p-1 backdrop-blur-sm">
              <TabsTrigger value="kanban" className="gap-1.5 rounded-full px-4">
                <LayoutGrid className="size-3.5" />
                Kanban
              </TabsTrigger>
              <TabsTrigger value="table" className="gap-1.5 rounded-full px-4">
                <Table2 className="size-3.5" />
                Tabla
              </TabsTrigger>
            </TabsList>

            <div className="relative w-full max-w-[220px] flex-1 sm:w-auto">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-text-muted" />
              <Input disabled placeholder="Buscar tareas..." className="h-9 rounded-full pl-8" />
            </div>

            <Button disabled>
              <Plus className="size-4" />
              Nueva tarea
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:h-full lg:grid-cols-5">
            {TASK_STATUSES.map((status, i) => (
              <div key={status} className="flex flex-col gap-3 lg:h-full lg:min-h-0">
                <div className="flex shrink-0 items-center justify-between px-0.5">
                  <StatusBadge status={status} />
                  {/* El conteo de tareas por estado sí es dato dinámico */}
                  <Skeleton className="h-3 w-4" />
                </div>
                <div
                  className={`flex flex-col gap-2.5 rounded-2xl p-2.5 ring-1 ring-inset lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${COLUMN_TINT[status]}`}
                >
                  {Array.from({ length: PLACEHOLDER_CARDS_BY_COLUMN[i] }).map((_, j) => (
                    <TaskCardSkeleton key={j} status={status} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Tabs>
      </div>
    </div>
  );
}
