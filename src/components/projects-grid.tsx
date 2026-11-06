"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FolderPlus, LayoutGrid, List, ListFilter, Pin, Plus, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ProjectCard, type ProjectCardData } from "@/components/project-card";
import { ProjectListRow } from "@/components/project-list-row";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { reorderProjects } from "@/lib/actions/projects";
import { PROJECT_STATUS_OPTIONS, STATUS_LABELS, type TaskStatus } from "@/lib/types";
import { cn } from "cn";

const VIEW_STORAGE_KEY = "valko-projects-view";
// Las altas/bajas de miembros o proyectos de otras personas son poco
// frecuentes acá, así que no justifican un canal de Realtime: alcanza con
// revalidar cada tanto (pausado si la pestaña no está visible) + el botón
// manual, que es justo lo que decidimos para esta pantalla.
const AUTO_REFRESH_MS = 45_000;

type View = "board" | "list";

function isView(value: string | null): value is View {
  return value === "board" || value === "list";
}

function timeAgoLabel(ms: number) {
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (seconds < 5) return "Actualizado ahora";
  if (seconds < 60) return `Actualizado hace ${seconds}s`;
  const minutes = Math.round(seconds / 60);
  return `Actualizado hace ${minutes} min`;
}

function LastRefreshedLabel({ at }: { at: number }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 5_000);
    return () => clearInterval(interval);
  }, []);

  return <span className="text-caption text-text-muted">{timeAgoLabel(at)}</span>;
}

function SortableProjectCard({ project, view }: { project: ProjectCardData; view: View }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: project.id,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };

  if (view === "list") {
    // La vista de lista no admite reordenar (el orden sigue siendo el de
    // la grilla); igual debe vivir dentro del SortableContext para que
    // los índices de arrastre del resto de la lista no se descuadren.
    return (
      <div ref={setNodeRef} style={style}>
        <ProjectListRow project={project} />
      </div>
    );
  }

  return (
    <ProjectCard
      project={project}
      dragRef={setNodeRef}
      dragStyle={style}
      dragHandleProps={{ ...attributes, ...listeners }}
      isDragging={isDragging}
    />
  );
}

function SortableGroup({
  id,
  items,
  view,
  onReorder,
}: {
  id: string;
  items: ProjectCardData[];
  view: View;
  onReorder: (ids: string[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((p) => p.id === active.id);
    const newIndex = items.findIndex((p) => p.id === over.id);
    onReorder(arrayMove(items, oldIndex, newIndex).map((p) => p.id));
  }

  return (
    // id fijo: dnd-kit genera ids internos para accesibilidad y, sin uno
    // propio, difieren entre el render de servidor y el del cliente.
    <DndContext id={id} sensors={sensors} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((p) => p.id)} strategy={rectSortingStrategy}>
        {items.map((project) => (
          <SortableProjectCard key={project.id} project={project} view={view} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

export function ProjectsGrid({ projects }: { projects: ProjectCardData[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<Set<TaskStatus>>(new Set());
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [items, setItems] = useState(projects);
  // El servidor es la fuente de verdad: si llega una lista nueva de props
  // (tras revalidar), se adopta durante el render en vez de en un efecto,
  // para no pisar un reordenamiento optimista con un render de más.
  const [syncedProjects, setSyncedProjects] = useState(projects);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => Date.now());
  if (projects !== syncedProjects) {
    setSyncedProjects(projects);
    setItems(projects);
  }
  const [, startTransition] = useTransition();
  const [isRefreshing, startRefresh] = useTransition();

  function refresh() {
    setLastRefreshedAt(Date.now());
    startRefresh(() => {
      router.refresh();
    });
  }

  // Revalida la lista cada tanto para reflejar altas/bajas de miembros o
  // proyectos hechas por otra persona, sin abrir un canal de Realtime
  // (ver nota en AUTO_REFRESH_MS). Se pausa si la pestaña no está visible.
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    function start() {
      if (interval) return;
      interval = setInterval(() => {
        setLastRefreshedAt(Date.now());
        router.refresh();
      }, AUTO_REFRESH_MS);
    }

    function stop() {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") start();
      else stop();
    }

    document.addEventListener("visibilitychange", handleVisibility);
    if (document.visibilityState === "visible") start();

    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [router]);

  // La vista se guarda en localStorage (preferencia del dispositivo) y
  // además se puede forzar por query param (?view=list), que es como el
  // command palette la cambia sin necesidad de un estado global.
  const urlView = searchParams.get("view");
  const [storedView, setStoredView] = useState<View>(() => {
    if (isView(urlView)) return urlView;
    if (typeof window === "undefined") return "board";
    try {
      const stored = localStorage.getItem(VIEW_STORAGE_KEY);
      return isView(stored) ? stored : "board";
    } catch {
      return "board";
    }
  });
  const view = isView(urlView) ? urlView : storedView;

  // Si la vista llega por query param (p. ej. desde el command palette),
  // se adopta como preferencia persistida también (durante el render,
  // igual que syncedProjects más arriba), para que al volver a /projects
  // sin el parámetro no se pierda el cambio.
  const [lastUrlView, setLastUrlView] = useState(urlView);
  if (isView(urlView) && urlView !== lastUrlView) {
    setLastUrlView(urlView);
    setStoredView(urlView);
  }

  // Mantiene localStorage sincronizado con la preferencia actual, venga
  // de un clic en el toggle o de la adopción de arriba.
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, storedView);
    } catch {
      // No crítico: la vista sigue funcionando para esta carga de página.
    }
  }, [storedView]);

  function setView(next: View) {
    setStoredView(next);
    if (urlView) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("view");
      router.replace(params.size ? `/projects?${params.toString()}` : "/projects");
    }
  }

  const hasQuery = search.trim().length > 0;
  const hasFilters = statusFilter.size > 0 || pinnedOnly;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((p) => {
      if (query && !p.name.toLowerCase().includes(query)) return false;
      if (pinnedOnly && !p.is_pinned) return false;
      if (statusFilter.size > 0 && !statusFilter.has(p.status)) return false;
      return true;
    });
  }, [items, search, statusFilter, pinnedOnly]);

  const pinned = filtered.filter((p) => p.is_pinned);
  const unpinned = filtered.filter((p) => !p.is_pinned);

  function toggleStatusFilter(status: TaskStatus) {
    setStatusFilter((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }

  function persistReorder(ids: string[], group: "pinned" | "unpinned") {
    setItems((prev) => {
      const groupSet = new Set(ids);
      const reorderedGroup = ids
        .map((id) => prev.find((p) => p.id === id))
        .filter((p): p is ProjectCardData => !!p);
      const rest = prev.filter((p) => !groupSet.has(p.id));
      return group === "pinned" ? [...reorderedGroup, ...rest] : [...rest, ...reorderedGroup];
    });
    startTransition(async () => {
      try {
        await reorderProjects(ids);
      } catch {
        toast.error("No se pudo guardar el nuevo orden.");
      }
    });
  }

  const listClassName =
    view === "list"
      ? "flex flex-col gap-2"
      : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar proyectos..."
            className="h-9 rounded-full pl-8"
          />
        </div>

        <Popover>
          <PopoverTrigger
            render={
              <button
                type="button"
                className={cn(
                  "relative flex h-9 items-center gap-1.5 rounded-full border px-3 text-small transition-colors",
                  hasFilters
                    ? "border-brand bg-brand-subtle text-brand"
                    : "border-border text-text-secondary hover:bg-surface-secondary"
                )}
              />
            }
          >
            <ListFilter className="size-3.5" />
            Filtros
            {hasFilters && (
              <span className="flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-white">
                {statusFilter.size + (pinnedOnly ? 1 : 0)}
              </span>
            )}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56">
            <p className="px-1 text-small font-medium text-text-primary">Estado</p>
            <div className="flex flex-col gap-1">
              {PROJECT_STATUS_OPTIONS.map((status) => (
                <label
                  key={status}
                  className="group/field-label flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 hover:bg-surface-secondary"
                >
                  <Checkbox
                    checked={statusFilter.has(status)}
                    onCheckedChange={() => toggleStatusFilter(status)}
                  />
                  <span className="text-small text-text-secondary">{STATUS_LABELS[status]}</span>
                </label>
              ))}
            </div>
            <div className="my-1 h-px bg-border" />
            <label className="group/field-label flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 hover:bg-surface-secondary">
              <Checkbox checked={pinnedOnly} onCheckedChange={(v) => setPinnedOnly(!!v)} />
              <span className="text-small text-text-secondary">Solo anclados</span>
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter(new Set());
                  setPinnedOnly(false);
                }}
                className="mt-1 px-1 text-left text-caption text-brand hover:underline"
              >
                Limpiar filtros
              </button>
            )}
          </PopoverContent>
        </Popover>

        <div className="ml-auto flex items-center gap-2">
          <LastRefreshedLabel at={lastRefreshedAt} />
          <button
            type="button"
            aria-label="Refrescar proyectos"
            onClick={refresh}
            disabled={isRefreshing}
            className="flex size-8 items-center justify-center rounded-full border border-border text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
          </button>
        </div>

        <div className="flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5">
          <button
            type="button"
            aria-label="Vista de tablero"
            aria-pressed={view === "board"}
            onClick={() => setView("board")}
            className={cn(
              "flex size-8 items-center justify-center rounded-full transition-colors",
              view === "board" ? "bg-brand-subtle text-brand" : "text-text-muted hover:text-text-primary"
            )}
          >
            <LayoutGrid className="size-4" />
          </button>
          <div className="h-5 w-px bg-border" />
          <button
            type="button"
            aria-label="Vista de lista compacta"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
            className={cn(
              "flex size-8 items-center justify-center rounded-full transition-colors",
              view === "list" ? "bg-brand-subtle text-brand" : "text-text-muted hover:text-text-primary"
            )}
          >
            <List className="size-4" />
          </button>
        </div>

        <NewProjectDialog
          trigger={
            <button
              type="button"
              className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Nuevo proyecto
            </button>
          }
        />
      </div>

      {filtered.length === 0 && (hasQuery || hasFilters) ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="text-body-strong text-text-primary">Sin resultados</p>
          <p className="text-small text-text-muted">
            {hasQuery
              ? `No encontramos proyectos para "${search}".`
              : "Ningún proyecto coincide con los filtros elegidos."}
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-16 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-brand-subtle text-brand">
            <FolderPlus className="size-6" />
          </div>
          <div>
            <p className="text-body-strong text-text-primary">Organiza tus proyectos</p>
            <p className="text-small text-text-muted">
              Crea el primero con el botón &quot;Nuevo proyecto&quot; de arriba.
            </p>
          </div>
        </div>
      ) : (
        <>
          {pinned.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="flex items-center gap-1.5 text-small font-medium text-text-secondary">
                <Pin className="size-3.5 fill-current text-brand" />
                Anclados
              </p>
              <div className={listClassName}>
                <SortableGroup
                  id="pinned-projects"
                  items={pinned}
                  view={view}
                  onReorder={(ids) => persistReorder(ids, "pinned")}
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {pinned.length > 0 && (
              <p className="text-small font-medium text-text-secondary">Todos los proyectos</p>
            )}
            <div className={listClassName}>
              <SortableGroup
                id="unpinned-projects"
                items={unpinned}
                view={view}
                onReorder={(ids) => persistReorder(ids, "unpinned")}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
