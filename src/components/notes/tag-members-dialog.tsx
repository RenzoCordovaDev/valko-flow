"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberTagPicker } from "@/components/member-picker";
import { tagNoteMember, untagNoteMember } from "@/lib/actions/notes";
import type { Profile } from "@/lib/types";

export function TagMembersDialog({
  noteId,
  taggedIds,
  profiles,
  open,
  onOpenChange,
}: {
  noteId: string;
  taggedIds: string[];
  profiles: Profile[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [, startTransition] = useTransition();

  function handleAdd(userId: string) {
    startTransition(async () => {
      try {
        await tagNoteMember(noteId, userId);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo etiquetar al miembro.");
      }
    });
  }

  function handleRemove(userId: string) {
    startTransition(async () => {
      try {
        await untagNoteMember(noteId, userId);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo quitar la etiqueta.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Etiquetar miembros</DialogTitle>
          <DialogDescription>
            La persona etiquetada podrá ver esta nota, aunque no editarla.
          </DialogDescription>
        </DialogHeader>

        <MemberTagPicker
          profiles={profiles}
          taggedIds={taggedIds}
          onAdd={handleAdd}
          onRemove={handleRemove}
        />
      </DialogContent>
    </Dialog>
  );
}
