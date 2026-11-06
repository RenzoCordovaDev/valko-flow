"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { cn } from "cn";

const MIN_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 300;

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else (ref as React.RefObject<T | null>).current = node;
    }
  };
}

// Detecta si el cursor está justo después de un "@palabra" (el @ debe
// venir precedido de inicio de texto o un espacio, para no disparar
// dentro de un email como "user@dominio"). Devuelve lo escrito después
// del @, o null si no hay una mención activa en el cursor.
function activeMentionQuery(text: string, caret: number): string | null {
  const uptoCaret = text.slice(0, caret);
  const match = uptoCaret.match(/(?:^|\s)@([^\s@]*)$/);
  return match ? match[1] : null;
}

// Busca perfiles en el servidor recién cuando hay una mención activa de
// 3+ letras, con debounce — nunca precarga el directorio completo.
function useMentionSearch(query: string | null) {
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = (query ?? "").trim();
    if (term.length < MIN_QUERY_LENGTH) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- limpia resultados viejos mientras no haya 3 letras
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const safeTerm = term.replace(/[%,()]/g, "");
    const timer = setTimeout(() => {
      const supabase = createClient();
      supabase
        .from("profiles")
        .select("id, full_name, email, avatar_url")
        .or(`full_name.ilike.%${safeTerm}%,email.ilike.%${safeTerm}%`)
        .limit(6)
        .then(({ data }) => {
          if (cancelled) return;
          setResults(data ?? []);
          setLoading(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return { results, loading };
}

export function MentionTextarea({
  ref,
  value,
  onChange,
  onMention,
  placeholder,
  className,
  onKeyDown,
  autoFocus,
}: {
  ref?: React.Ref<HTMLTextAreaElement>;
  value: string;
  onChange: (value: string) => void;
  onMention: (profile: Profile) => void;
  placeholder?: string;
  className?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  autoFocus?: boolean;
}) {
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState(0);
  const { results: matches, loading } = useMentionSearch(mentionQuery);
  const mentionActive = mentionQuery !== null;
  const term = (mentionQuery ?? "").trim();
  const showMinLengthHint = mentionActive && term.length > 0 && term.length < MIN_QUERY_LENGTH;

  function selectMention(profile: Profile) {
    const el = innerRef.current;
    if (!el) return;

    const caret = el.selectionStart ?? value.length;
    const uptoCaret = value.slice(0, caret);
    const atIndex = uptoCaret.lastIndexOf("@");
    if (atIndex === -1) return;

    const name = profile.full_name || profile.email || "miembro";
    const before = value.slice(0, atIndex);
    const after = value.slice(caret);
    const inserted = `@${name} `;

    onChange(`${before}${inserted}${after}`);
    onMention(profile);
    setMentionQuery(null);

    requestAnimationFrame(() => {
      const pos = before.length + inserted.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  }

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = e.target.value;
    onChange(next);
    const caret = e.target.selectionStart ?? next.length;
    setMentionQuery(activeMentionQuery(next, caret));
    setHighlighted(0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (mentionActive && matches.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlighted((h) => (h + 1) % matches.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlighted((h) => (h - 1 + matches.length) % matches.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        selectMention(matches[highlighted]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }
    onKeyDown?.(e);
  }

  return (
    <div className="relative">
      <Textarea
        ref={mergeRefs(innerRef, ref)}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className={className}
      />
      {mentionActive && (showMinLengthHint || loading || matches.length > 0) && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 flex flex-col gap-0.5 rounded-lg border border-border bg-popover p-1 shadow-md">
          {showMinLengthHint ? (
            <p className="px-2 py-3 text-center text-small text-text-muted">
              Escribí al menos 3 letras.
            </p>
          ) : loading && matches.length === 0 ? (
            <div className="flex items-center justify-center gap-2 px-2 py-3 text-small text-text-muted">
              <Loader2 className="size-3.5 animate-spin" />
              Buscando...
            </div>
          ) : (
            matches.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectMention(p);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
                  i === highlighted ? "bg-surface-secondary" : "hover:bg-surface-secondary"
                )}
              >
                <Avatar size="sm">
                  {p.avatar_url && <AvatarImage src={p.avatar_url} alt="" />}
                  <AvatarFallback>
                    {(p.full_name || p.email || "?").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="flex-1 truncate">{p.full_name || p.email}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
