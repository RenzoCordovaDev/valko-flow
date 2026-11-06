"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  deleteProject,
  duplicateProject,
  setProjectArchived,
  toggleProjectPin,
  toggleProjectPriority,
  updateProjectStatus,
} from "@/lib/actions/projects";
import { resolveStatusLabels, type StatusLabels, type TaskStatus } from "@/lib/types";

// Centraliza las acciones de proyecto (anclar, cambiar estado, duplicar,
// archivar, eliminar) que ProjectCard y ProjectListRow necesitaban cada
// una por su lado: antes eran ~60 líneas idénticas en cada componente.
export function useProjectActions(project: {
  id: string;
  name: string;
  is_pinned: boolean;
  is_priority: boolean;
  status_labels: StatusLabels;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const statusLabels = resolveStatusLabels(project.status_labels);

  function go(path: string = `/projects/${project.id}`) {
    router.push(path);
  }

  function togglePin(e?: { stopPropagation: () => void }) {
    e?.stopPropagation();
    startTransition(async () => {
      try {
        await toggleProjectPin(project.id, !project.is_pinned);
      } catch {
        toast.error("No se pudo actualizar el anclado.");
      }
    });
  }

  function togglePriority(e?: { stopPropagation: () => void }) {
    e?.stopPropagation();
    startTransition(async () => {
      try {
        await toggleProjectPriority(project.id, !project.is_priority);
      } catch {
        toast.error("No se pudo actualizar el foco principal.");
      }
    });
  }

  function changeStatus(status: TaskStatus) {
    startTransition(async () => {
      try {
        await updateProjectStatus(project.id, status);
        toast.success(`"${project.name}" ahora está en ${statusLabels[status]}.`);
      } catch {
        toast.error("No se pudo cambiar el estado.");
      }
    });
  }

  function duplicate() {
    startTransition(async () => {
      try {
        await duplicateProject(project.id);
        toast.success(`Se duplicó "${project.name}".`);
      } catch {
        toast.error("No se pudo duplicar el proyecto.");
      }
    });
  }

  function archive() {
    startTransition(async () => {
      try {
        await setProjectArchived(project.id, true);
        toast.success(`"${project.name}" se archivó.`);
      } catch {
        toast.error("No se pudo archivar el proyecto.");
      }
    });
  }

  function remove() {
    if (!confirm(`¿Eliminar "${project.name}"? Esta acción no se puede deshacer.`)) return;
    startTransition(async () => {
      try {
        await deleteProject(project.id);
        toast.success("Proyecto eliminado.");
      } catch {
        toast.error("No se pudo eliminar el proyecto.");
      }
    });
  }

  return {
    pending,
    statusLabels,
    go,
    togglePin,
    togglePriority,
    changeStatus,
    duplicate,
    archive,
    remove,
  };
}
