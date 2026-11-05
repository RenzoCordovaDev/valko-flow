"use client";

import { useState } from "react";
import { Pin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  PROJECT_ICONS,
  PROJECT_ICON_KEYS,
  PROJECT_COLORS,
  PROJECT_COLOR_KEYS,
  type ProjectIconKey,
  type ProjectColorKey,
} from "@/lib/project-visuals";
import type { Project } from "@/lib/types";
import { cn } from "cn";

export function ProjectFormFields({
  defaultValues,
}: {
  defaultValues?: Partial<Project>;
}) {
  const [icon, setIcon] = useState<ProjectIconKey | null>(
    (defaultValues?.icon as ProjectIconKey) ?? null
  );
  const [color, setColor] = useState<ProjectColorKey | null>(
    (defaultValues?.color as ProjectColorKey) ?? null
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-name">Nombre</Label>
        <Input
          id="project-name"
          name="name"
          required
          autoFocus
          defaultValue={defaultValues?.name ?? ""}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="project-description">Descripción</Label>
        <Textarea
          id="project-description"
          name="description"
          rows={3}
          defaultValue={defaultValues?.description ?? ""}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Ícono</Label>
        <input type="hidden" name="icon" value={icon ?? ""} />
        <div className="flex flex-wrap gap-2">
          {PROJECT_ICON_KEYS.map((key) => {
            const Icon = PROJECT_ICONS[key];
            const selected = icon === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                aria-label={`Ícono ${key}`}
                onClick={() => setIcon(selected ? null : key)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg border text-text-secondary transition-colors hover:border-brand hover:text-brand",
                  selected ? "border-brand bg-brand-subtle text-brand" : "border-border"
                )}
              >
                <Icon className="size-4" />
              </button>
            );
          })}
        </div>
        <p className="text-caption text-text-muted">
          Si no eliges ninguno, se asigna uno al azar.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Color</Label>
        <input type="hidden" name="color" value={color ?? ""} />
        <div className="flex flex-wrap gap-2">
          {PROJECT_COLOR_KEYS.map((key) => {
            const selected = color === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                aria-label={`Color ${key}`}
                onClick={() => setColor(selected ? null : key)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-surface transition-all",
                  PROJECT_COLORS[key].solid,
                  selected ? "ring-2 ring-text-primary" : "ring-0"
                )}
              />
            );
          })}
        </div>
      </div>

      <label className="group/field-label flex w-fit cursor-pointer items-center gap-2">
        <Checkbox name="is_pinned" defaultChecked={defaultValues?.is_pinned ?? false} />
        <span className="flex items-center gap-1 text-small text-text-secondary">
          <Pin className="size-3.5" />
          Anclar este proyecto
        </span>
      </label>
    </div>
  );
}
