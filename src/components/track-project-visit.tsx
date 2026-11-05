"use client";

import { useEffect } from "react";

const STORAGE_KEY = "valko-recent-projects";
const MAX_RECENTS = 8;

export interface RecentProject {
  id: string;
  name: string;
  visitedAt: number;
}

export function readRecentProjects(): RecentProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Se usa solo del lado del cliente: registra la visita a un proyecto para
// la sección "Recientes" del command palette. No toca la base de datos.
export function TrackProjectVisit({ projectId, name }: { projectId: string; name: string }) {
  useEffect(() => {
    try {
      const existing = readRecentProjects().filter((p) => p.id !== projectId);
      const next = [{ id: projectId, name, visitedAt: Date.now() }, ...existing].slice(
        0,
        MAX_RECENTS
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage puede no estar disponible (modo privado); no es crítico.
    }
  }, [projectId, name]);

  return null;
}
