"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, FolderKanban, LayoutGrid, List, NotebookPen, Plus, Search } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { QuickNoteDialog } from "@/components/quick-note-dialog";
import { createClient } from "@/lib/supabase/client";
import { resolveProjectVisual } from "@/lib/project-visuals";
import { readRecentProjects } from "@/components/track-project-visit";
import { cn } from "cn";

interface ProjectHit {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
}

function CommandItem({
  icon: Icon,
  label,
  onSelect,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small text-text-primary transition-colors hover:bg-surface-secondary"
    >
      <Icon className="size-4 text-text-muted" />
      {label}
    </button>
  );
}

// Se monta una sola vez en el shell de la app; abre/cierra con Ctrl/⌘+K
// desde cualquier página. La lista de proyectos se carga recién al abrir
// (no en cada carga de página) para no pesar la navegación normal.
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<ProjectHit[] | null>(null);
  const loading = open && projects === null;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }

  useEffect(() => {
    if (!open || projects !== null) return;
    const supabase = createClient();
    supabase
      .from("projects")
      .select("id, name, icon, color")
      .eq("is_archived", false)
      .order("position", { ascending: true })
      .then(({ data }) => {
        setProjects(data ?? []);
      });
  }, [open, projects]);

  const recents = readRecentProjects();
  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return projects.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
  }, [projects, query]);

  function go(path: string) {
    setOpen(false);
    router.push(path);
  }

  function goView(view: "board" | "list") {
    setOpen(false);
    router.push(`/projects?view=${view}`);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="top-24 max-w-lg -translate-y-0 gap-0 overflow-hidden p-0"
        >
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredProjects[0]) {
                  go(`/projects/${filteredProjects[0].id}`);
                }
              }}
              placeholder="Buscar proyectos o escribe un comando..."
              className="h-12 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
            />
            <kbd className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] text-text-muted">
              Esc
            </kbd>
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {!query && (
              <div className="flex flex-col gap-0.5">
                <p className="px-2.5 pb-1 pt-2 text-caption font-medium text-text-muted">
                  Acciones
                </p>
                <CommandItem
                  icon={Plus}
                  label="Nuevo proyecto"
                  onSelect={() => {
                    setOpen(false);
                    setCreateOpen(true);
                  }}
                />
                <CommandItem
                  icon={NotebookPen}
                  label="Nueva nota"
                  onSelect={() => {
                    setOpen(false);
                    setNoteOpen(true);
                  }}
                />
                <CommandItem icon={FolderKanban} label="Ir a Proyectos" onSelect={() => go("/projects")} />
                <CommandItem icon={LayoutGrid} label="Vista de tablero" onSelect={() => goView("board")} />
                <CommandItem icon={List} label="Vista de lista" onSelect={() => goView("list")} />
              </div>
            )}

            {!query && recents.length > 0 && (
              <div className="mt-1 flex flex-col gap-0.5">
                <p className="px-2.5 pb-1 pt-2 text-caption font-medium text-text-muted">
                  Recientes
                </p>
                {recents.map((r) => (
                  <CommandItem
                    key={r.id}
                    icon={Clock}
                    label={r.name}
                    onSelect={() => go(`/projects/${r.id}`)}
                  />
                ))}
              </div>
            )}

            {query && (
              <div className="flex flex-col gap-0.5">
                <p className="px-2.5 pb-1 pt-2 text-caption font-medium text-text-muted">
                  Proyectos
                </p>
                {loading ? (
                  <p className="px-2.5 py-3 text-small text-text-muted">Cargando...</p>
                ) : filteredProjects.length === 0 ? (
                  <p className="px-2.5 py-3 text-small text-text-muted">
                    Sin resultados para &quot;{query}&quot;.
                  </p>
                ) : (
                  filteredProjects.map((p) => {
                    const { Icon, tint, text } = resolveProjectVisual(p);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => go(`/projects/${p.id}`)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small text-text-primary transition-colors hover:bg-surface-secondary"
                      >
                        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", tint, text)}>
                          <Icon className="size-3.5" />
                        </span>
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <NewProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
      <QuickNoteDialog open={noteOpen} onOpenChange={setNoteOpen} />
    </>
  );
}
