"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createNote } from "@/lib/actions/notes";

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
  const [pending, startTransition] = useTransition();

  function handleSave() {
    const content = value.trim();
    if (!content) return;

    startTransition(async () => {
      try {
        await createNote(content);
        toast.success("Nota guardada.");
        setValue("");
        onOpenChange(false);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo guardar la nota.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setValue("");
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva nota</DialogTitle>
          <DialogDescription>
            Se guarda sola, sin proyecto. Podrás asociarla después desde Herramientas.
          </DialogDescription>
        </DialogHeader>

        <Textarea
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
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
