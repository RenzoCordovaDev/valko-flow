"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TaskFormFields } from "@/components/task-form-fields";
import { createTask } from "@/lib/actions/tasks";
import type { Profile, TaskStatus } from "@/lib/types";

export function NewTaskDialog({
  projectId,
  profiles,
  defaultStatus,
  statusLabels,
  trigger,
}: {
  projectId: string;
  profiles: Profile[];
  defaultStatus?: TaskStatus;
  statusLabels?: Record<string, string>;
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await createTask(projectId, formData);
        setOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <Plus className="size-4" />
              Nueva tarea
            </Button>
          )
        }
      />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <form action={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nueva tarea</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <TaskFormFields
              profiles={profiles}
              defaultValues={defaultStatus ? { status: defaultStatus } : undefined}
              statusLabels={statusLabels}
            />
            {error && <p className="mt-2 text-small text-priority-urgent">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creando..." : "Crear tarea"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
