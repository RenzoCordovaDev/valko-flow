import {
  Briefcase,
  Database,
  Flag,
  FolderKanban,
  Globe,
  Layers,
  Rocket,
  Sparkles,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";

export const PROJECT_ICONS = {
  rocket: Rocket,
  users: Users,
  database: Database,
  target: Target,
  layers: Layers,
  folder: FolderKanban,
  sparkles: Sparkles,
  flag: Flag,
  briefcase: Briefcase,
  globe: Globe,
} satisfies Record<string, LucideIcon>;

export type ProjectIconKey = keyof typeof PROJECT_ICONS;
export const PROJECT_ICON_KEYS = Object.keys(PROJECT_ICONS) as ProjectIconKey[];

// `solid` es para el selector de color (una muestra llena); `tint`+`text`
// son el fondo claro y el color del ícono en la tarjeta. La barra de
// progreso NO usa `solid`: siempre es Brand, para no confundir avance
// con los colores semánticos de estado que `solid` puede tomar.
export const PROJECT_COLORS = {
  indigo: { solid: "bg-brand", tint: "bg-brand-subtle", text: "text-brand" },
  blue: { solid: "bg-status-new", tint: "bg-status-new-bg", text: "text-status-new" },
  orange: {
    solid: "bg-status-blocked",
    tint: "bg-status-blocked-bg",
    text: "text-status-blocked",
  },
  green: {
    solid: "bg-status-completed",
    tint: "bg-status-completed-bg",
    text: "text-status-completed",
  },
  purple: {
    solid: "bg-status-progress",
    tint: "bg-status-progress-bg",
    text: "text-status-progress",
  },
} satisfies Record<string, { solid: string; tint: string; text: string }>;

export type ProjectColorKey = keyof typeof PROJECT_COLORS;
export const PROJECT_COLOR_KEYS = Object.keys(PROJECT_COLORS) as ProjectColorKey[];

// Elección determinística a partir del id: así un proyecto sin ícono/color
// explícito (datos antiguos) siempre se ve igual en vez de cambiar en cada carga.
function hash(value: string, salt: number) {
  let h = salt;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) >>> 0;
  }
  return h;
}

function isIconKey(value: string | null): value is ProjectIconKey {
  return !!value && value in PROJECT_ICONS;
}

function isColorKey(value: string | null): value is ProjectColorKey {
  return !!value && value in PROJECT_COLORS;
}

export function resolveProjectVisual(project: {
  id: string;
  icon: string | null;
  color: string | null;
}) {
  const iconKey = isIconKey(project.icon)
    ? project.icon
    : PROJECT_ICON_KEYS[hash(project.id, 7) % PROJECT_ICON_KEYS.length];
  const colorKey = isColorKey(project.color)
    ? project.color
    : PROJECT_COLOR_KEYS[hash(project.id, 13) % PROJECT_COLOR_KEYS.length];

  return {
    iconKey,
    colorKey,
    Icon: PROJECT_ICONS[iconKey],
    ...PROJECT_COLORS[colorKey],
  };
}

// Elección realmente aleatoria para cuando el usuario no elige nada al crear
// un proyecto: se guarda una sola vez, no se recalcula en cada render.
export function randomProjectVisual() {
  return {
    iconKey: PROJECT_ICON_KEYS[Math.floor(Math.random() * PROJECT_ICON_KEYS.length)],
    colorKey: PROJECT_COLOR_KEYS[Math.floor(Math.random() * PROJECT_COLOR_KEYS.length)],
  };
}
