"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProjectFormFields } from "@/components/project-form-fields";
import { createProject } from "@/lib/actions/projects";

export function NewProjectDialog({
  trigger,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: {
  trigger?: React.ReactElement;
  // Control externo (p. ej. desde el command palette); sin estas props
  // el diálogo maneja su propio estado con el trigger de siempre.
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
} = {}) {
  const router = useRouter();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = onOpenChangeProp ?? setOpenState;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createProject(formData);
        setOpen(false);
        router.push(`/projects/${id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {(trigger || openProp === undefined) && (
        <DialogTrigger
          render={
            trigger ?? (
              <Button>
                <Plus className="size-4" />
                Nuevo proyecto
              </Button>
            )
          }
        />
      )}
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form action={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nuevo proyecto</DialogTitle>
            <DialogDescription>
              Define un nombre, un ícono y un color para identificarlo.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ProjectFormFields />
            {error && <p className="mt-2 text-small text-priority-urgent">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creando..." : "Crear proyecto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
