"use client";

import { useRef, useState, useTransition } from "react";
import { ExternalLink, ImagePlus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ProjectFormFields } from "@/components/project-form-fields";
import { MemberTagPicker } from "@/components/member-picker";
import { updateProject } from "@/lib/actions/projects";
import {
  addProjectLink,
  addProjectMember,
  deleteProjectAttachment,
  removeProjectLink,
  removeProjectMember,
  uploadProjectAttachment,
} from "@/lib/actions/project-settings";
import type { Profile, Project, ProjectLink } from "@/lib/types";

export interface ProjectAttachmentWithUrl {
  id: string;
  storage_path: string;
  label: string | null;
  url: string;
}

export function ProjectSettingsSheet({
  project,
  profiles,
  memberIds,
  links,
  attachments,
  open,
  onOpenChange,
}: {
  project: Project;
  profiles: Profile[];
  memberIds: string[];
  links: ProjectLink[];
  attachments: ProjectAttachmentWithUrl[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleSaveGeneral(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await updateProject(project.id, formData);
        toast.success("Proyecto actualizado.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error inesperado.");
      }
    });
  }

  function handleAddMember(userId: string) {
    startTransition(async () => {
      try {
        await addProjectMember(project.id, userId);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo agregar al miembro.");
      }
    });
  }

  function handleRemoveMember(userId: string) {
    startTransition(async () => {
      try {
        await removeProjectMember(project.id, userId);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo quitar al miembro.");
      }
    });
  }

  function handleAddLink(formData: FormData) {
    startTransition(async () => {
      try {
        await addProjectLink(project.id, formData);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo agregar el enlace.");
      }
    });
  }

  function handleRemoveLink(linkId: string) {
    startTransition(() => removeProjectLink(linkId, project.id));
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const formData = new FormData();
    formData.set("file", file);
    startTransition(async () => {
      try {
        await uploadProjectAttachment(project.id, formData);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo subir la captura.");
      }
    });
  }

  function handleDeleteAttachment(attachment: ProjectAttachmentWithUrl) {
    if (!confirm("¿Eliminar esta captura? Esta acción no se puede deshacer.")) return;
    startTransition(async () => {
      try {
        await deleteProjectAttachment(attachment.id, attachment.storage_path, project.id);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "No se pudo eliminar la captura.");
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Configurar proyecto</SheetTitle>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-6">
          <form
            key={`${project.id}-${project.updated_at}`}
            action={handleSaveGeneral}
            className="flex flex-col gap-4"
          >
            <p className="text-body-strong text-text-primary">Datos generales</p>
            <ProjectFormFields defaultValues={project} />
            {error && <p className="text-small text-priority-urgent">{error}</p>}
            <Button type="submit" disabled={pending} className="self-start">
              {pending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </form>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Miembros</p>
            <MemberTagPicker
              profiles={profiles}
              taggedIds={memberIds}
              onAdd={handleAddMember}
              onRemove={handleRemoveMember}
              nonRemovableIds={project.created_by ? [project.created_by] : []}
            />
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Enlaces</p>
            <div className="flex flex-col gap-2">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                >
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 truncate text-small text-brand hover:underline"
                  >
                    <ExternalLink className="size-3.5 shrink-0" />
                    <span className="truncate">{link.label || link.url}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemoveLink(link.id)}
                    className="text-text-muted hover:text-priority-urgent"
                    aria-label="Quitar enlace"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form action={handleAddLink} className="flex gap-2">
              <Input name="url" placeholder="https://..." required className="flex-1" />
              <Input name="label" placeholder="Etiqueta" className="w-28" />
              <Button type="submit" variant="outline" size="sm">
                Añadir
              </Button>
            </form>
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <p className="text-body-strong text-text-primary">Capturas</p>
            <div className="grid grid-cols-3 gap-2">
              {attachments.map((a) => (
                <div
                  key={a.id}
                  className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-secondary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- imagen subida por el usuario a Storage, sin dominios fijos que configurar en next/image */}
                  <img
                    src={a.url}
                    alt={a.label || "Captura del proyecto"}
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteAttachment(a)}
                    aria-label="Eliminar captura"
                    className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                disabled={pending}
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-text-muted transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-50"
              >
                <ImagePlus className="size-5" />
                <span className="text-caption">Agregar</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleFileSelected}
              />
            </div>
            <p className="text-caption text-text-muted">PNG, JPG, WEBP o GIF. Máximo 5MB.</p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
