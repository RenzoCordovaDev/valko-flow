"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { associateNoteProject } from "@/lib/actions/notes";
import type { NoteWithProject, ProjectOption } from "@/components/notes/notes-list";

const NONE = "__none__";

export function AssociateProjectDialog({
  note,
  projects,
  open,
  onOpenChange,
}: {
  note: NoteWithProject;
  projects: ProjectOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [projectId, setProjectId] = useState(note.project_id ?? NONE);
  const [pending, startTransition] = useTransition();

  const items: Record<string, string> = { [NONE]: "Sin proyecto" };
  for (const p of projects) items[p.id] = p.name;

  function handleSave() {
    const value = projectId === NONE ? null : projectId;
    startTransition(async () => {
      try {
        await associateNoteProject(note.id, value);
        toast.success(value ? "Nota asociada al proyecto." : "Nota desasociada.");
        onOpenChange(false);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo asociar la nota.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Asociar nota a un proyecto</DialogTitle>
          <DialogDescription>
            La nota sigue siendo tuya; esto solo la vincula a un proyecto para encontrarla ahí
            después.
          </DialogDescription>
        </DialogHeader>

        <Select
          value={projectId}
          onValueChange={(v) => setProjectId(String(v))}
          items={items}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Elegir proyecto..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Sin proyecto</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DialogFooter>
          <Button disabled={pending} onClick={handleSave}>
            {pending ? "Guardando..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
