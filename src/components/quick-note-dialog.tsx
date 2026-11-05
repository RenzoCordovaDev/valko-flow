"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MentionTextarea } from "@/components/mention-textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { createNote } from "@/lib/actions/notes";
import type { Profile } from "@/lib/types";

// Captura instantánea desde cualquier pantalla (abierta desde el command
// palette): guarda y listo, sin navegar a /tools ni pedir proyecto.
export function QuickNoteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [value, setValue] = useState("");
  const [taggedIds, setTaggedIds] = useState<string[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [pending, startTransition] = useTransition();

  // Los perfiles solo hacen falta para el buscador de "@menciones"; se
  // cargan recién al abrir, igual que los proyectos del command palette.
  useEffect(() => {
    if (!open || profiles.length) return;
    const supabase = createClient();
    supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url")
      .order("full_name")
      .then(({ data }) => {
        if (data) setProfiles(data);
      });
  }, [open, profiles.length]);

  function handleSave() {
    const content = value.trim();
    if (!content) return;

    startTransition(async () => {
      try {
        await createNote(content, taggedIds);
        toast.success("Nota guardada.");
        setValue("");
        setTaggedIds([]);
        onOpenChange(false);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo guardar la nota.");
      }
    });
  }

  function handleMention(profile: Profile) {
    setTaggedIds((ids) => (ids.includes(profile.id) ? ids : [...ids, profile.id]));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setValue("");
          setTaggedIds([]);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva nota</DialogTitle>
          <DialogDescription>
            Se guarda sola, sin proyecto. Escribe @ para etiquetar a alguien.
          </DialogDescription>
        </DialogHeader>

        <MentionTextarea
          value={value}
          onChange={setValue}
          onMention={handleMention}
          profiles={profiles}
          autoFocus
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              handleSave();
            }
          }}
          placeholder="Escribe algo rápido..."
          className="min-h-28"
        />

        <DialogFooter>
          <Button disabled={pending || !value.trim()} onClick={handleSave}>
            {pending ? "Guardando..." : "Guardar nota"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
