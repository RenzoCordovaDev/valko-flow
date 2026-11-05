"use client";

import { useMemo, useState } from "react";
import { NoteCard } from "@/components/notes/note-card";
import type { Note, Profile, TaggedMember } from "@/lib/types";

export interface ProjectOption {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
}

export interface NoteWithProject extends Note {
  project: ProjectOption | null;
  note_tagged_members: (TaggedMember & { profile: Profile })[];
}

type View = "active" | "shared" | "converted";

export function NotesList({
  notes,
  projects,
  profiles,
  currentUserId,
}: {
  notes: NoteWithProject[];
  projects: ProjectOption[];
  profiles: Profile[];
  currentUserId: string;
}) {
  const [view, setView] = useState<View>("active");

  const mine = useMemo(() => notes.filter((n) => n.created_by === currentUserId), [notes, currentUserId]);
  const active = useMemo(() => mine.filter((n) => !n.converted_task_id), [mine]);
  const converted = useMemo(() => mine.filter((n) => n.converted_task_id), [mine]);
  const shared = useMemo(
    () => notes.filter((n) => n.created_by !== currentUserId),
    [notes, currentUserId]
  );

  const visible = view === "shared" ? shared : view === "converted" ? converted : active;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-caption font-medium">
        {view !== "active" && (
          <button
            type="button"
            onClick={() => setView("active")}
            className="text-brand hover:underline"
          >
            Ver mis notas
          </button>
        )}
        {view !== "shared" && shared.length > 0 && (
          <button
            type="button"
            onClick={() => setView("shared")}
            className="text-brand hover:underline"
          >
            Ver compartidas conmigo ({shared.length})
          </button>
        )}
        {view !== "converted" && converted.length > 0 && (
          <button
            type="button"
            onClick={() => setView("converted")}
            className="text-brand hover:underline"
          >
            Ver convertidas ({converted.length})
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-small text-text-muted">
          {view === "shared"
            ? "Nadie compartió una nota contigo todavía."
            : view === "converted"
              ? "Todavía no convertiste ninguna nota en tarea."
              : "Escribe algo arriba para empezar a capturar ideas."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              projects={projects}
              profiles={profiles}
              isOwner={note.created_by === currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
