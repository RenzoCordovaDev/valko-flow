"use client";

import { useMemo, useState } from "react";
import { NoteCard } from "@/components/notes/note-card";
import type { Note } from "@/lib/types";

export interface ProjectOption {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
}

export interface NoteWithProject extends Note {
  project: ProjectOption | null;
}

export function NotesList({
  notes,
  projects,
}: {
  notes: NoteWithProject[];
  projects: ProjectOption[];
}) {
  const [showConverted, setShowConverted] = useState(false);

  const active = useMemo(() => notes.filter((n) => !n.converted_task_id), [notes]);
  const converted = useMemo(() => notes.filter((n) => n.converted_task_id), [notes]);
  const visible = showConverted ? converted : active;

  return (
    <div className="flex flex-col gap-3">
      {converted.length > 0 && (
        <button
          type="button"
          onClick={() => setShowConverted((v) => !v)}
          className="self-start text-caption font-medium text-brand hover:underline"
        >
          {showConverted ? "Ver notas activas" : `Ver convertidas (${converted.length})`}
        </button>
      )}

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-small text-text-muted">
          {showConverted
            ? "Todavía no convertiste ninguna nota en tarea."
            : "Escribe algo arriba para empezar a capturar ideas."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((note) => (
            <NoteCard key={note.id} note={note} projects={projects} />
          ))}
        </div>
      )}
    </div>
  );
}
