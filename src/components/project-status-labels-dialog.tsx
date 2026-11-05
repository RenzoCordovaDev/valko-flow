"use client";

import { useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProjectStatusLabels } from "@/lib/actions/projects";
import { STATUS_LABELS, TASK_STATUSES, type StatusLabels } from "@/lib/types";

export function ProjectStatusLabelsDialog({
  projectId,
  statusLabels,
  open,
  onOpenChange,
}: {
  projectId: string;
  statusLabels: StatusLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await updateProjectStatusLabels(projectId, formData);
        onOpenChange(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form action={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nombres de las etapas</DialogTitle>
            <DialogDescription>
              Personaliza cómo se llama cada etapa del flujo en este proyecto. Déjalo
              vacío para usar el nombre por defecto.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-4">
            {TASK_STATUSES.map((status) => (
              <div key={status} className="flex flex-col gap-1.5">
                <Label htmlFor={`label-${status}`}>{STATUS_LABELS[status]}</Label>
                <Input
                  id={`label-${status}`}
                  name={status}
                  placeholder={STATUS_LABELS[status]}
                  defaultValue={statusLabels[status] ?? ""}
                />
              </div>
            ))}
            {error && <p className="text-small text-priority-urgent">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
