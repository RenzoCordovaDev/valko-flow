"use client";

import { useMemo, useState, useTransition } from "react";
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
import { FolderPlus, Pin, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ProjectCard, type ProjectCardData } from "@/components/project-card";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { reorderProjects } from "@/lib/actions/projects";

function SortableProjectCard({ project }: { project: ProjectCardData }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: project.id,
  });

  return (
    <ProjectCard
      project={project}
      dragRef={setNodeRef}
      dragStyle={{ transform: CSS.Transform.toString(transform), transition }}
      dragHandleProps={{ ...attributes, ...listeners }}
      isDragging={isDragging}
    />
  );
}

function SortableGroup({
  id,
  items,
  onReorder,
}: {
  id: string;
  items: ProjectCardData[];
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
          <SortableProjectCard key={project.id} project={project} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

export function ProjectsGrid({ projects }: { projects: ProjectCardData[] }) {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState(projects);
  // El servidor es la fuente de verdad: si llega una lista nueva de props
  // (tras revalidar), se adopta durante el render en vez de en un efecto,
  // para no pisar un reordenamiento optimista con un render de más.
  const [syncedProjects, setSyncedProjects] = useState(projects);
  if (projects !== syncedProjects) {
    setSyncedProjects(projects);
    setItems(projects);
  }
  const [, startTransition] = useTransition();

  const hasQuery = search.trim().length > 0;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter((p) => p.name.toLowerCase().includes(query));
  }, [items, search]);

  const pinned = filtered.filter((p) => p.is_pinned);
  const unpinned = filtered.filter((p) => !p.is_pinned);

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

  return (
    <div className="flex flex-col gap-6">
      <div className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-text-muted" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar proyectos..."
          className="h-9 rounded-full pl-8"
        />
      </div>

      {filtered.length === 0 && hasQuery ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="text-body-strong text-text-primary">Sin resultados</p>
          <p className="text-small text-text-muted">
            No encontramos proyectos para &quot;{search}&quot;.
          </p>
        </div>
      ) : (
        <>
          {pinned.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="flex items-center gap-1.5 text-small font-medium text-text-secondary">
                <Pin className="size-3.5 fill-current text-brand" />
                Anclados
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <SortableGroup
                  id="pinned-projects"
                  items={pinned}
                  onReorder={(ids) => persistReorder(ids, "pinned")}
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {pinned.length > 0 && (
              <p className="text-small font-medium text-text-secondary">Todos los proyectos</p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {!hasQuery && (
                <NewProjectDialog
                  trigger={
                    <button
                      type="button"
                      className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border bg-surface-secondary/50 p-5 text-center transition-colors hover:border-brand hover:bg-brand-subtle/40"
                    >
                      <div className="flex size-14 items-center justify-center rounded-full bg-brand-subtle text-brand">
                        <FolderPlus className="size-6" />
                      </div>
                      <div>
                        <p className="text-body-strong text-text-primary">
                          Organiza tus proyectos
                        </p>
                        <p className="text-small text-text-muted">
                          Crea un nuevo proyecto y comienza a trabajar en tus ideas.
                        </p>
                      </div>
                      <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground">
                        + Nuevo proyecto
                      </span>
                    </button>
                  }
                />
              )}
              <SortableGroup
                id="unpinned-projects"
                items={unpinned}
                onReorder={(ids) => persistReorder(ids, "unpinned")}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
