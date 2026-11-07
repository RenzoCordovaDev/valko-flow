"use client";

import { useRef, useState } from "react";
import {
  AtSign,
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Underline as UnderlineIcon,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 1000;

export function TitleField({
  defaultValue = "",
  placeholder,
}: {
  defaultValue?: string;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="title">
        Título <span className="text-priority-urgent">*</span>
      </Label>
      <Input
        id="title"
        name="title"
        required
        autoFocus
        maxLength={TITLE_MAX_LENGTH}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder ?? "Ej. Contactar con cliente para validar requisitos..."}
      />
      <span className="self-end text-caption text-text-muted">
        {value.length}/{TITLE_MAX_LENGTH}
      </span>
    </div>
  );
}

function wrapSelection(textarea: HTMLTextAreaElement, before: string, after: string = before) {
  const { selectionStart, selectionEnd, value } = textarea;
  const selected = value.slice(selectionStart, selectionEnd);
  const next = value.slice(0, selectionStart) + before + selected + after + value.slice(selectionEnd);
  return {
    next,
    cursorStart: selectionStart + before.length,
    cursorEnd: selectionStart + before.length + selected.length,
  };
}

function prefixLines(textarea: HTMLTextAreaElement, makePrefix: (i: number) => string) {
  const { selectionStart, selectionEnd, value } = textarea;
  const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
  let lineEnd = value.indexOf("\n", selectionEnd);
  if (lineEnd === -1) lineEnd = value.length;
  const lines = value.slice(lineStart, lineEnd).split("\n");
  const prefixed = lines.map((line, i) => `${makePrefix(i)}${line}`).join("\n");
  return {
    next: value.slice(0, lineStart) + prefixed + value.slice(lineEnd),
    cursorStart: lineStart,
    cursorEnd: lineStart + prefixed.length,
  };
}

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary"
    >
      <Icon className="size-3.5" />
    </button>
  );
}

// Barra de formato minimalista sobre un <textarea> plano: inserta sintaxis
// tipo markdown alrededor de la selección (no es un editor WYSIWYG). Lo que
// escribe acá lo interpreta renderInlineMarkdown al mostrar la descripción
// en modo lectura, para que no se vean los asteriscos crudos.
export function DescriptionField({ defaultValue = "" }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const ref = useRef<HTMLTextAreaElement>(null);

  function apply(
    fn: (el: HTMLTextAreaElement) => { next: string; cursorStart: number; cursorEnd: number }
  ) {
    const el = ref.current;
    if (!el) return;
    const { next, cursorStart, cursorEnd } = fn(el);
    const clamped = next.slice(0, DESCRIPTION_MAX_LENGTH);
    setValue(clamped);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        Math.min(cursorStart, clamped.length),
        Math.min(cursorEnd, clamped.length)
      );
    });
  }

  function handleLink() {
    const url = window.prompt("URL del enlace");
    if (!url) return;
    apply((el) => wrapSelection(el, "[", `](${url})`));
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="description">Descripción</Label>
      <div className="overflow-hidden rounded-lg border border-input transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <div className="flex items-center gap-0.5 border-b border-border bg-surface-secondary/50 px-1.5 py-1">
          <ToolbarButton icon={Bold} label="Negrita" onClick={() => apply((el) => wrapSelection(el, "**"))} />
          <ToolbarButton icon={Italic} label="Cursiva" onClick={() => apply((el) => wrapSelection(el, "*"))} />
          <ToolbarButton
            icon={UnderlineIcon}
            label="Subrayado"
            onClick={() => apply((el) => wrapSelection(el, "__"))}
          />
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          <ToolbarButton
            icon={List}
            label="Lista"
            onClick={() => apply((el) => prefixLines(el, () => "- "))}
          />
          <ToolbarButton
            icon={ListOrdered}
            label="Lista numerada"
            onClick={() => apply((el) => prefixLines(el, (i) => `${i + 1}. `))}
          />
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          <ToolbarButton icon={Link2} label="Enlace" onClick={handleLink} />
          <ToolbarButton
            icon={AtSign}
            label="Mencionar"
            onClick={() => apply((el) => wrapSelection(el, "@", ""))}
          />
        </div>
        <textarea
          ref={ref}
          id="description"
          name="description"
          rows={3}
          maxLength={DESCRIPTION_MAX_LENGTH}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Agregá más detalles, contexto o instrucciones..."
          className="w-full resize-none bg-transparent px-2.5 py-2 text-sm text-text-primary outline-none placeholder:text-text-muted"
        />
      </div>
      <span className="self-end text-caption text-text-muted">
        {value.length}/{DESCRIPTION_MAX_LENGTH}
      </span>
    </div>
  );
}
