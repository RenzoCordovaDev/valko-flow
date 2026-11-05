"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MentionTextarea } from "@/components/mention-textarea";
import { createNote } from "@/lib/actions/notes";
import type { Profile } from "@/lib/types";

export function QuickCaptureForm({ profiles }: { profiles: Profile[] }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [taggedIds, setTaggedIds] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function submit() {
    const content = value.trim();
    if (!content) return;

    startTransition(async () => {
      try {
        await createNote(content, taggedIds);
        setValue("");
        setTaggedIds([]);
        router.refresh();
        textareaRef.current?.focus();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo guardar la nota.");
      }
    });
  }

  function handleMention(profile: Profile) {
    setTaggedIds((ids) => (ids.includes(profile.id) ? ids : [...ids, profile.id]));
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <MentionTextarea
        ref={textareaRef}
        value={value}
        onChange={setValue}
        onMention={handleMention}
        profiles={profiles}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Escribe algo rápido para no perderlo... (@ para etiquetar)"
        className="min-h-20 resize-none border-none bg-transparent px-0 text-body shadow-none focus-visible:ring-0"
      />
      <div className="flex items-center justify-between">
        <span className="text-caption text-text-muted">
          Ctrl/⌘ + Enter para guardar · @ para etiquetar
        </span>
        <Button size="sm" disabled={pending || !value.trim()} onClick={submit}>
          {pending ? "Guardando..." : "Guardar nota"}
        </Button>
      </div>
    </div>
  );
}
