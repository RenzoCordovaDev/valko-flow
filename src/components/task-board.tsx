"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { TaskCard } from "@/components/task-card";
import { TaskDetailSheet } from "@/components/task-detail-sheet";
import { NewTaskDialog } from "@/components/new-task-dialog";
import {
  TASK_STATUSES,
  STATUS_LABELS,
  type Profile,
  type TaskWithRelations,
} from "@/lib/types";

export function TaskBoard({
  projectId,
  tasks,
  profiles,
}: {
  projectId: string;
  tasks: TaskWithRelations[];
  profiles: Profile[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedId) ?? null,
    [tasks, selectedId]
  );

  const columns = useMemo(() => {
    const grouped: Record<string, TaskWithRelations[]> = {};
    for (const status of TASK_STATUSES) grouped[status] = [];
    for (const task of tasks) grouped[task.status]?.push(task);
    return grouped;
  }, [tasks]);

  return (
    <div className="flex flex-col gap-5 p-6 sm:p-8">
      <Tabs defaultValue="kanban">
        <div className="flex items-center justify-between gap-4">
          <TabsList>
            <TabsTrigger value="kanban">Kanban</TabsTrigger>
            <TabsTrigger value="table">Tabla</TabsTrigger>
          </TabsList>
          <NewTaskDialog projectId={projectId} profiles={profiles} />
        </div>

        <TabsContent value="kanban" className="mt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TASK_STATUSES.map((status) => (
              <div key={status} className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-0.5">
                  <StatusBadge status={status} />
                  <span className="text-caption text-text-muted">
                    {columns[status].length}
                  </span>
                </div>
                <div className="flex flex-col gap-2.5 rounded-xl bg-surface-secondary p-2.5">
                  {columns[status].length === 0 ? (
                    <p className="px-2 py-4 text-center text-small text-text-muted">
                      Sin tareas
                    </p>
                  ) : (
                    columns[status].map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onClick={() => setSelectedId(task.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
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
                {tasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-text-muted">
                      Sin tareas todavía.
                    </TableCell>
                  </TableRow>
                ) : (
                  tasks.map((task) => (
                    <TableRow
                      key={task.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(task.id)}
                    >
                      <TableCell className="font-medium text-text-primary">
                        {task.title}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} />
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
        profiles={profiles}
        open={!!selectedTask}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />

      <p className="text-caption text-text-muted">
        {STATUS_LABELS.new} → {STATUS_LABELS.in_progress} → {STATUS_LABELS.blocked} →{" "}
        {STATUS_LABELS.completed} / {STATUS_LABELS.discarded}. Cambia el estado desde el
        detalle de la tarea.
      </p>
    </div>
  );
}
