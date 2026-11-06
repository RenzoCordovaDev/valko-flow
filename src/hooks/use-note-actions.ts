"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { convertNoteToTask, deleteNote, toggleNotePriority } from "@/lib/actions/notes";

// Centraliza las acciones de nota (convertir en tarea, eliminar) que usa
// NoteCard, siguiendo el mismo patrón que useProjectActions.
export function useNoteActions(note: {
  id: string;
  project_id: string | null;
  is_priority: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function togglePriority(e?: { stopPropagation: () => void }) {
    e?.stopPropagation();
    startTransition(async () => {
      try {
        await toggleNotePriority(note.id, !note.is_priority);
      } catch {
        toast.error("No se pudo actualizar la prioridad.");
      }
    });
  }

  function convert(projectName: string) {
    if (!note.project_id) return;
    if (!confirm(`¿Convertir esta nota en una tarea nueva en "${projectName}"?`)) return;

    startTransition(async () => {
      try {
        await convertNoteToTask(note.id, note.project_id!);
        toast.success("Nota convertida en tarea.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo convertir la nota.");
      }
    });
  }

  function remove() {
    if (!confirm("¿Eliminar esta nota? Esta acción no se puede deshacer.")) return;

    startTransition(async () => {
      try {
        await deleteNote(note.id);
        toast.success("Nota eliminada.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo eliminar la nota.");
      }
    });
  }

  return { pending, convert, remove, togglePriority };
}
