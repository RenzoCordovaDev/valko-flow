"use client";

import { useEffect, useMemo, useState } from "react";
import { NoteCard } from "@/components/notes/note-card";
import { NOTE_SELECT } from "@/lib/queries";
import { createClient } from "@/lib/supabase/client";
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

// Mantiene la lista al día en vivo: las políticas RLS ya limitan lo que
// llega acá a "mis notas" y "notas donde me etiquetaron", así que no hace
// falta ningún filtro adicional por columna — solo reaccionar al evento.
function useRealtimeNotes(initialNotes: NoteWithProject[], currentUserId: string) {
  const [notes, setNotes] = useState(initialNotes);
  // El servidor sigue siendo la fuente de verdad en cada navegación: si
  // llega una lista nueva de props (tras revalidar), se adopta durante el
  // render en vez de en un efecto, para no disparar un re-render extra.
  const [syncedInitialNotes, setSyncedInitialNotes] = useState(initialNotes);
  if (initialNotes !== syncedInitialNotes) {
    setSyncedInitialNotes(initialNotes);
    setNotes(initialNotes);
  }

  useEffect(() => {
    if (!currentUserId) return;
    const supabase = createClient();

    function upsertNote(id: string) {
      supabase
        .from("notes")
        .select(NOTE_SELECT)
        .eq("id", id)
        .single()
        .then(({ data }) => {
          if (!data) return;
          const fresh = data as unknown as NoteWithProject;
          setNotes((prev) => {
            const exists = prev.some((n) => n.id === id);
            return exists ? prev.map((n) => (n.id === id ? fresh : n)) : [fresh, ...prev];
          });
        });
    }

    function removeNote(id: string) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }

    const channel = supabase
      .channel("notes-and-tags")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notes" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) removeNote(oldId);
            return;
          }
          upsertNote((payload.new as { id: string }).id);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "note_tagged_members" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const old = payload.old as { note_id?: string; user_id?: string };
            if (old.user_id === currentUserId && old.note_id) {
              setNotes((prev) =>
                prev.filter((n) => n.id !== old.note_id || n.created_by === currentUserId)
              );
            }
            return;
          }
          const row = payload.new as { note_id: string; user_id: string };
          if (row.user_id === currentUserId) upsertNote(row.note_id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  return notes;
}

export function NotesList({
  notes: initialNotes,
  projects,
  currentUserId,
}: {
  notes: NoteWithProject[];
  projects: ProjectOption[];
  currentUserId: string;
}) {
  const notes = useRealtimeNotes(initialNotes, currentUserId);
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
              isOwner={note.created_by === currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
