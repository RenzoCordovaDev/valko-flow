"use client";

import { useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  CheckCircle2,
  ClipboardList,
  LayoutGrid,
  Rocket,
  Search,
  Settings2,
  ShieldAlert,
  Table2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { TaskCard } from "@/components/task-card";
import { TaskDetailSheet } from "@/components/task-detail-sheet";
import { NewTaskDialog } from "@/components/new-task-dialog";
import { ProjectStatusLabelsDialog } from "@/components/project-status-labels-dialog";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { TASK_SELECT } from "@/lib/queries";
import { createClient } from "@/lib/supabase/client";
import {
  TASK_STATUSES,
  resolveStatusLabels,
  type StatusLabels,
  type TaskStatus,
  type TaskWithRelations,
} from "@/lib/types";
import { cn } from "cn";

// Mantiene el tablero al día entre varios miembros conectados a la vez:
// escucha altas/bajas/cambios de tareas del proyecto y refetchea solo la
// fila afectada (con sus relaciones) para mezclarla en el estado local.
function useRealtimeTasks(projectId: string, initialTasks: TaskWithRelations[]) {
  const [tasks, setTasks] = useState(initialTasks);
  // El servidor sigue siendo la fuente de verdad en cada navegación: si
  // llega una lista nueva de props (tras revalidar), se adopta durante el
  // render en vez de en un efecto, para no disparar un re-render extra.
  const [syncedInitialTasks, setSyncedInitialTasks] = useState(initialTasks);
  if (initialTasks !== syncedInitialTasks) {
    setSyncedInitialTasks(initialTasks);
    setTasks(initialTasks);
  }

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`project-${projectId}-tasks`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `project_id=eq.${projectId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string }).id;
            if (!oldId) return;
            setTasks((prev) => prev.filter((t) => t.id !== oldId));
            return;
          }

          const id = (payload.new as { id: string }).id;
          supabase
            .from("tasks")
            .select(TASK_SELECT)
            .eq("id", id)
            .single()
            .then(({ data }) => {
              if (!data) return;
              const fresh = data as unknown as TaskWithRelations;
              setTasks((prev) => {
                const exists = prev.some((t) => t.id === id);
                return exists
                  ? prev.map((t) => (t.id === id ? fresh : t))
                  : [fresh, ...prev];
              });
            });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId]);

  return tasks;
}

const COLUMN_STYLES: Record<
  TaskStatus,
  {
    surface: string;
    ring: string;
    accentText: string;
    accentBorder: string;
    accentBg: string;
    icon: typeof ClipboardList;
    emptyMessage: string;
  }
> = {
  new: {
    surface: "bg-status-new-bg/60",
    ring: "ring-status-new-border",
    accentText: "text-status-new",
    accentBorder: "border-status-new",
    accentBg: "bg-status-new/10 hover:bg-status-new/20",
    icon: ClipboardList,
    emptyMessage: "Agrega tu primera tarea para comenzar.",
  },
  in_progress: {
    surface: "bg-status-progress-bg/60",
    ring: "ring-status-progress-border",
    accentText: "text-status-progress",
    accentBorder: "border-status-progress",
    accentBg: "bg-status-progress/10 hover:bg-status-progress/20",
    icon: Rocket,
    emptyMessage: "Arranca una tarea cuando quieras.",
  },
  blocked: {
    surface: "bg-status-blocked-bg/60",
    ring: "ring-status-blocked-border",
    accentText: "text-status-blocked",
    accentBorder: "border-status-blocked",
    accentBg: "bg-status-blocked/10 hover:bg-status-blocked/20",
    icon: ShieldAlert,
    emptyMessage: "No hay tareas bloqueadas por el momento.",
  },
  completed: {
    surface: "bg-status-completed-bg/60",
    ring: "ring-status-completed-border",
    accentText: "text-status-completed",
    accentBorder: "border-status-completed",
    accentBg: "bg-status-completed/10 hover:bg-status-completed/20",
    icon: CheckCircle2,
    emptyMessage: "¡Excelente! Todo al día.",
  },
  discarded: {
    surface: "bg-status-discarded-bg/60",
    ring: "ring-status-discarded-border",
    accentText: "text-status-discarded",
    accentBorder: "border-status-discarded",
    accentBg: "bg-status-discarded/10 hover:bg-status-discarded/20",
    icon: Trash2,
    emptyMessage: "No hay tareas descartadas.",
  },
};

function KanbanColumn({
  status,
  tasks,
  projectId,
  statusLabels,
  onSelect,
}: {
  status: TaskStatus;
  tasks: TaskWithRelations[];
  projectId: string;
  statusLabels: Record<TaskStatus, string>;
  onSelect: (id: string) => void;
}) {
  const style = COLUMN_STYLES[status];
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const Icon = style.icon;

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <div className="flex shrink-0 items-center justify-between px-0.5">
        <StatusBadge status={status} label={statusLabels[status]} />
        <span className="flex size-5 items-center justify-center rounded-full bg-surface text-caption font-medium text-text-secondary">
          {tasks.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex flex-col gap-2.5 rounded-2xl p-2.5 ring-1 ring-inset transition-shadow lg:min-h-0 lg:flex-1 lg:overflow-y-auto",
          style.surface,
          style.ring,
          isOver && "ring-2 ring-brand"
        )}
      >
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-2 py-6 text-center">
            <div className={cn("flex size-12 items-center justify-center rounded-full bg-surface", style.accentText)}>
              <Icon className="size-6" />
            </div>
            <div>
              <p className="text-small font-medium text-text-primary">Sin tareas</p>
              <p className="text-caption text-text-muted">{style.emptyMessage}</p>
            </div>
            <NewTaskDialog
              projectId={projectId}
              defaultStatus={status}
              statusLabels={statusLabels}
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  className={cn("rounded-full border-2 bg-surface", style.accentBorder, style.accentText)}
                >
                  Nueva tarea
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                projectId={projectId}
                onClick={() => onSelect(task.id)}
              />
            ))}
            {status === "in_progress" && (
              <div className="flex flex-col items-center gap-1 px-2 py-4 text-center">
                <Rocket className="size-7 text-status-progress" />
                <p className="text-small font-medium text-text-primary">¡Gran avance!</p>
                <p className="text-caption text-text-muted">Sigue así.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function TaskBoard({
  projectId,
  projectName,
  tasks: initialTasks,
  statusLabels: statusLabelsOverride,
}: {
  projectId: string;
  projectName: string;
  tasks: TaskWithRelations[];
  statusLabels?: StatusLabels;
}) {
  const tasks = useRealtimeTasks(projectId, initialTasks);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [labelsDialogOpen, setLabelsDialogOpen] = useState(false);
  const [, startTransition] = useTransition();

  const statusLabels = useMemo(
    () => resolveStatusLabels(statusLabelsOverride),
    [statusLabelsOverride]
  );

  const [optimisticTasks, setOptimisticStatus] = useOptimistic(
    tasks,
    (state, { taskId, status }: { taskId: string; status: TaskStatus }) =>
      state.map((t) => (t.id === taskId ? { ...t, status } : t))
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const selectedTask = useMemo(
    () => optimisticTasks.find((t) => t.id === selectedId) ?? null,
    [optimisticTasks, selectedId]
  );

  const activeTask = useMemo(
    () => optimisticTasks.find((t) => t.id === activeId) ?? null,
    [optimisticTasks, activeId]
  );

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return optimisticTasks;
    return optimisticTasks.filter((t) => t.title.toLowerCase().includes(query));
  }, [optimisticTasks, search]);

  const columns = useMemo(() => {
    const grouped: Record<string, TaskWithRelations[]> = {};
    for (const status of TASK_STATUSES) grouped[status] = [];
    for (const task of filteredTasks) grouped[task.status]?.push(task);
    return grouped;
  }, [filteredTasks]);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const taskId = event.active.id as string;
    const newStatus = event.over?.id as TaskStatus | undefined;
    const task = tasks.find((t) => t.id === taskId);
    if (!newStatus || !task || task.status === newStatus) return;

    startTransition(async () => {
      setOptimisticStatus({ taskId, status: newStatus });
      try {
        await updateTaskStatus(taskId, projectId, newStatus);
        toast.success(`"${task.title}" ahora está en ${statusLabels[newStatus]}.`);
      } catch {
        toast.error("No se pudo mover la tarea.");
      }
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-5 p-6 sm:p-8">
      <Tabs defaultValue="kanban" className="lg:min-h-0 lg:flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="h-11 gap-1 rounded-full border border-border bg-surface/80 p-1 backdrop-blur-sm">
            <TabsTrigger
              value="kanban"
              className="gap-1.5 rounded-full px-4 data-active:bg-brand data-active:text-white"
            >
              <LayoutGrid className="size-3.5" />
              Kanban
            </TabsTrigger>
            <TabsTrigger
              value="table"
              className="gap-1.5 rounded-full px-4 data-active:bg-brand data-active:text-white"
            >
              <Table2 className="size-3.5" />
              Tabla
            </TabsTrigger>
          </TabsList>

          <div className="relative order-last w-full sm:order-none sm:w-auto sm:max-w-[220px] sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar tareas..."
              className="h-9 rounded-full pl-8"
            />
          </div>

          <Button
            variant="outline"
            size="icon"
            aria-label="Nombres de las etapas"
            onClick={() => setLabelsDialogOpen(true)}
          >
            <Settings2 className="size-4" />
          </Button>

          <NewTaskDialog projectId={projectId} statusLabels={statusLabels} />
        </div>

        <TabsContent value="kanban" className="mt-5 min-h-0">
          <DndContext
            id="kanban-board"
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveId(null)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:h-full lg:grid-cols-5">
              {TASK_STATUSES.map((status) => (
                <KanbanColumn
                  key={status}
                  status={status}
                  tasks={columns[status]}
                  projectId={projectId}
                  statusLabels={statusLabels}
                  onSelect={setSelectedId}
                />
              ))}
            </div>
            <DragOverlay dropAnimation={{ duration: 200, easing: "ease-out" }}>
              {activeTask && (
                <div className="w-64 rotate-3 rounded-lg border border-border-strong bg-surface p-3.5 shadow-2xl">
                  <p className="text-body-strong text-text-primary">{activeTask.title}</p>
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </TabsContent>

        <TabsContent value="table" className="mt-5">
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Fecha fin</TableHead>
                  <TableHead>Compromiso</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-text-muted">
                      Sin tareas todavía.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTasks.map((task) => (
                    <TableRow
                      key={task.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(task.id)}
                    >
                      <TableCell className="font-medium text-text-primary">
                        {task.title}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} label={statusLabels[task.status]} />
                      </TableCell>
                      <TableCell>
                        <PriorityBadge priority={task.priority} />
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {task.assignee?.full_name || task.assignee?.email || "—"}
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {task.due_date ?? "—"}
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {task.commitment_date ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <TaskDetailSheet
        task={selectedTask}
        projectId={projectId}
        projectName={projectName}
        statusLabels={statusLabels}
        open={!!selectedTask}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />

      <ProjectStatusLabelsDialog
        projectId={projectId}
        statusLabels={statusLabelsOverride ?? {}}
        open={labelsDialogOpen}
        onOpenChange={setLabelsDialogOpen}
      />

      <p className="shrink-0 text-caption text-text-muted">
        {statusLabels.new} → {statusLabels.in_progress} → {statusLabels.blocked} →{" "}
        {statusLabels.completed} / {statusLabels.discarded}. Arrastra una tarjeta entre
        columnas o cambia el estado desde el detalle de la tarea.
      </p>
    </div>
  );
}
