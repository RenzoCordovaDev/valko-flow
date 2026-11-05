"use client";

import { useMemo, useState } from "react";
import { Check, Plus, Search, UserRound, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Profile } from "@/lib/types";
import { cn } from "cn";

function initial(profile: Profile) {
  return (profile.full_name || profile.email || "?").charAt(0).toUpperCase();
}

function MemberAvatar({ profile }: { profile: Profile | null }) {
  if (!profile) {
    return (
      <Avatar size="sm">
        <AvatarFallback>
          <UserRound className="size-3 text-text-muted" />
        </AvatarFallback>
      </Avatar>
    );
  }
  return (
    <Avatar size="sm">
      {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt="" />}
      <AvatarFallback>{initial(profile)}</AvatarFallback>
    </Avatar>
  );
}

function useFilteredProfiles(profiles: Profile[], query: string) {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        (p.full_name || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q)
    );
  }, [profiles, query]);
}

function SearchList({
  query,
  onQueryChange,
  children,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
        <Search className="size-3.5 shrink-0 text-text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Buscar por nombre o email..."
          className="h-6 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
        />
      </div>
      <div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto p-1.5">{children}</div>
    </>
  );
}

// Selector único con búsqueda: reemplaza un <select> plano de responsable.
// Mantiene un <input type="hidden"> para seguir funcionando dentro de un
// <form action={...}> existente (mismo truco que el ícono/color de
// ProjectFormFields).
export function MemberCombobox({
  name,
  profiles,
  defaultValue,
  placeholder = "Sin asignar",
}: {
  name: string;
  profiles: Profile[];
  defaultValue?: string | null;
  placeholder?: string;
}) {
  const [value, setValue] = useState<string | null>(defaultValue ?? null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useFilteredProfiles(profiles, query);
  const selected = profiles.find((p) => p.id === value) ?? null;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <input type="hidden" name={name} value={value ?? ""} />
      <PopoverTrigger
        render={
          <button
            type="button"
            className="flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-transparent px-2.5 text-left text-sm transition-colors hover:border-ring dark:bg-input/30"
          />
        }
      >
        <MemberAvatar profile={selected} />
        <span className={cn("flex-1 truncate", !selected && "text-muted-foreground")}>
          {selected ? selected.full_name || selected.email : placeholder}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-0 p-0">
        <SearchList query={query} onQueryChange={setQuery}>
          <button
            type="button"
            onClick={() => {
              setValue(null);
              setOpen(false);
            }}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-text-secondary hover:bg-surface-secondary"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-surface-secondary text-text-muted">
              <X className="size-3" />
            </span>
            Sin asignar
          </button>
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-center text-small text-text-muted">Sin resultados.</p>
          ) : (
            filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setValue(p.id);
                  setOpen(false);
                }}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-secondary"
              >
                <MemberAvatar profile={p} />
                <span className="flex-1 truncate">{p.full_name || p.email}</span>
                {value === p.id && <Check className="size-3.5 shrink-0 text-brand" />}
              </button>
            ))
          )}
        </SearchList>
      </PopoverContent>
    </Popover>
  );
}

// Selector múltiple (etiquetar miembros): avatares de los ya etiquetados +
// un botón "+" que abre el mismo buscador para agregar. `onAdd`/`onRemove`
// deciden qué hacer (llamar una server action, actualizar estado local,
// etc.) — este componente no conoce tareas ni notas.
export function MemberTagPicker({
  profiles,
  taggedIds,
  onAdd,
  onRemove,
  readOnly = false,
  nonRemovableIds = [],
}: {
  profiles: Profile[];
  taggedIds: string[];
  onAdd: (userId: string) => void;
  onRemove: (userId: string) => void;
  readOnly?: boolean;
  // Miembros que aparecen en la lista pero no se pueden quitar desde acá
  // (p. ej. el creador del proyecto, que siempre es miembro).
  nonRemovableIds?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const available = profiles.filter((p) => !taggedIds.includes(p.id));
  const filtered = useFilteredProfiles(available, query);
  const tagged = profiles.filter((p) => taggedIds.includes(p.id));

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tagged.map((p) => (
        <span
          key={p.id}
          className="flex items-center gap-1.5 rounded-full bg-surface-secondary py-0.5 pr-1.5 pl-1 text-small text-text-primary"
        >
          <MemberAvatar profile={p} />
          <span className="max-w-24 truncate">{p.full_name || p.email}</span>
          {!readOnly && !nonRemovableIds.includes(p.id) && (
            <button
              type="button"
              onClick={() => onRemove(p.id)}
              aria-label={`Quitar a ${p.full_name || p.email}`}
              className="flex size-4 items-center justify-center rounded-full text-text-muted hover:bg-surface hover:text-priority-urgent"
            >
              <X className="size-2.5" />
            </button>
          )}
        </span>
      ))}

      {tagged.length === 0 && readOnly && (
        <span className="text-small text-text-muted">Nadie etiquetado todavía.</span>
      )}

      {!readOnly && (
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setQuery("");
          }}
        >
          <PopoverTrigger
            render={
              <button
                type="button"
                className="flex size-7 items-center justify-center rounded-full border border-dashed border-border text-text-muted transition-colors hover:border-brand hover:text-brand"
                aria-label="Etiquetar miembro"
              />
            }
          >
            <Plus className="size-3.5" />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 gap-0 p-0">
            <SearchList query={query} onQueryChange={setQuery}>
              {filtered.length === 0 ? (
                <p className="px-2 py-3 text-center text-small text-text-muted">
                  {available.length === 0 ? "Ya están todos etiquetados." : "Sin resultados."}
                </p>
              ) : (
                filtered.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onAdd(p.id);
                      setQuery("");
                    }}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-secondary"
                  >
                    <MemberAvatar profile={p} />
                    <span className="flex-1 truncate">{p.full_name || p.email}</span>
                  </button>
                ))
              )}
            </SearchList>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
