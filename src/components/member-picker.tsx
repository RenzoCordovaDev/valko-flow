"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Plus, Search, UserRound, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { cn } from "cn";

const MIN_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 300;

// Sin `scope`: busca en todo el directorio de usuarios (para invitar a
// alguien nuevo a un proyecto, o etiquetar en una nota). Con `scope`:
// busca solo entre los miembros de ese proyecto (para asignar/etiquetar
// dentro de una tarea, donde etiquetar a un no-miembro no tendría sentido
// — no podría ver la tarea).
export type MemberSearchScope = { projectId: string } | undefined;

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

function matchesQuery(profile: Profile, term: string) {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  return (
    (profile.full_name || "").toLowerCase().includes(q) ||
    (profile.email || "").toLowerCase().includes(q)
  );
}

// Busca miembros bajo demanda, nunca precarga la lista completa de
// usuarios al renderizar la página. Con `scope` (un proyecto puntual),
// trae una sola vez a sus miembros (lista chica y acotada por la propia
// membresía) y filtra en memoria mientras se escribe. Sin `scope`
// (directorio completo), busca en el servidor recién a partir de 3
// letras y con debounce, para no golpear la base en cada tecla.
function useMemberSearch(scope: MemberSearchScope, query: string, open: boolean) {
  const [projectMembers, setProjectMembers] = useState<Profile[] | null>(null);
  const [globalResults, setGlobalResults] = useState<Profile[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loadingGlobal, setLoadingGlobal] = useState(false);

  useEffect(() => {
    if (!open || !scope || projectMembers !== null) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dispara el spinner antes de la consulta, que es justo el efecto buscado
    setLoadingMembers(true);
    const supabase = createClient();
    supabase
      .from("project_members")
      .select("profile:profiles(id, full_name, email, avatar_url)")
      .eq("project_id", scope.projectId)
      .then(({ data }) => {
        if (cancelled) return;
        setProjectMembers(((data ?? []) as unknown as { profile: Profile }[]).map((r) => r.profile));
        setLoadingMembers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, scope, projectMembers]);

  useEffect(() => {
    if (scope || !open) return;
    const term = query.trim();
    if (term.length < MIN_QUERY_LENGTH) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- limpia resultados viejos al borrar texto, antes de que el usuario llegue a 3 letras
      setGlobalResults([]);
      setLoadingGlobal(false);
      return;
    }
    let cancelled = false;
    setLoadingGlobal(true);
    const safeTerm = term.replace(/[%,()]/g, "");
    const timer = setTimeout(() => {
      const supabase = createClient();
      supabase
        .from("profiles")
        .select("id, full_name, email, avatar_url")
        .or(`full_name.ilike.%${safeTerm}%,email.ilike.%${safeTerm}%`)
        .limit(8)
        .then(({ data }) => {
          if (cancelled) return;
          setGlobalResults(data ?? []);
          setLoadingGlobal(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [scope, query, open]);

  if (scope) {
    return {
      mode: "project" as const,
      results: (projectMembers ?? []).filter((p) => matchesQuery(p, query)),
      loading: loadingMembers,
    };
  }
  return { mode: "global" as const, results: globalResults, loading: loadingGlobal };
}

function SearchHeader({
  query,
  onQueryChange,
  loading,
  placeholder,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  loading: boolean;
  placeholder: string;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
      <Search className="size-3.5 shrink-0 text-text-muted" />
      <input
        autoFocus
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={placeholder}
        className="h-6 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
      />
      {loading && <Loader2 className="size-3.5 shrink-0 animate-spin text-text-muted" />}
    </div>
  );
}

// Selector único con búsqueda: reemplaza un <select> plano de responsable.
// Mantiene un <input type="hidden"> para seguir funcionando dentro de un
// <form action={...}> existente (mismo truco que el ícono/color de
// ProjectFormFields). `initialProfile` es el perfil ya conocido (viene de
// un join existente, p. ej. task.assignee) para no tener que resolverlo
// con otra consulta.
export function MemberCombobox({
  name,
  initialProfile = null,
  defaultValue,
  placeholder = "Sin asignar",
  scope,
}: {
  name: string;
  initialProfile?: Profile | null;
  defaultValue?: string | null;
  placeholder?: string;
  scope?: MemberSearchScope;
}) {
  const [value, setValue] = useState<string | null>(defaultValue ?? null);
  const [selected, setSelected] = useState<Profile | null>(initialProfile);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { results, loading, mode } = useMemberSearch(scope, query, open);
  const term = query.trim();
  const showMinLengthHint = mode === "global" && term.length > 0 && term.length < MIN_QUERY_LENGTH;
  const showEmpty = !showMinLengthHint && !loading && results.length === 0 && (mode === "project" || term.length >= MIN_QUERY_LENGTH);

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
        <SearchHeader
          query={query}
          onQueryChange={setQuery}
          loading={loading}
          placeholder={mode === "project" ? "Buscar miembro..." : "Escribí 3+ letras..."}
        />
        <div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto p-1.5">
          <button
            type="button"
            onClick={() => {
              setValue(null);
              setSelected(null);
              setOpen(false);
            }}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-text-secondary hover:bg-surface-secondary"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-surface-secondary text-text-muted">
              <X className="size-3" />
            </span>
            Sin asignar
          </button>
          {showMinLengthHint ? (
            <p className="px-2 py-3 text-center text-small text-text-muted">
              Escribí al menos 3 letras.
            </p>
          ) : showEmpty ? (
            <p className="px-2 py-3 text-center text-small text-text-muted">Sin resultados.</p>
          ) : (
            results.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setValue(p.id);
                  setSelected(p);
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
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Selector múltiple (etiquetar miembros): avatares de los ya etiquetados +
// un botón "+" que abre el mismo buscador para agregar. `initialTagged`
// son los perfiles ya conocidos (de un join existente); `onAdd`/`onRemove`
// deciden qué hacer con el cambio (server action, estado local, etc.) —
// este componente no conoce tareas ni notas.
export function MemberTagPicker({
  initialTagged,
  onAdd,
  onRemove,
  readOnly = false,
  nonRemovableIds = [],
  scope,
}: {
  initialTagged: Profile[];
  onAdd: (profile: Profile) => void;
  onRemove: (userId: string) => void;
  readOnly?: boolean;
  // Miembros que aparecen en la lista pero no se pueden quitar desde acá
  // (p. ej. el creador del proyecto, que siempre es miembro).
  nonRemovableIds?: string[];
  scope?: MemberSearchScope;
}) {
  const [tagged, setTagged] = useState<Profile[]>(initialTagged);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { results, loading, mode } = useMemberSearch(scope, query, open);
  const taggedIds = tagged.map((p) => p.id);
  const available = results.filter((p) => !taggedIds.includes(p.id));
  const term = query.trim();
  const showMinLengthHint = mode === "global" && term.length > 0 && term.length < MIN_QUERY_LENGTH;

  function handleAdd(profile: Profile) {
    setTagged((t) => (t.some((p) => p.id === profile.id) ? t : [...t, profile]));
    onAdd(profile);
    setQuery("");
  }

  function handleRemove(userId: string) {
    setTagged((t) => t.filter((p) => p.id !== userId));
    onRemove(userId);
  }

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
              onClick={() => handleRemove(p.id)}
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
            <SearchHeader
              query={query}
              onQueryChange={setQuery}
              loading={loading}
              placeholder={mode === "project" ? "Buscar miembro..." : "Escribí 3+ letras..."}
            />
            <div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto p-1.5">
              {showMinLengthHint ? (
                <p className="px-2 py-3 text-center text-small text-text-muted">
                  Escribí al menos 3 letras.
                </p>
              ) : available.length === 0 && !loading ? (
                <p className="px-2 py-3 text-center text-small text-text-muted">
                  {mode === "project" ? "Ya están todos etiquetados." : "Sin resultados."}
                </p>
              ) : (
                available.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAdd(p)}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-secondary"
                  >
                    <MemberAvatar profile={p} />
                    <span className="flex-1 truncate">{p.full_name || p.email}</span>
                  </button>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
