"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ATTACHMENTS_BUCKET = "project-attachments";

function nullable(value: FormDataEntryValue | null) {
  const str = String(value ?? "").trim();
  return str.length ? str : null;
}

export async function addProjectMember(projectId: string, userId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("project_members")
    .insert({ project_id: projectId, user_id: userId, role: "member" });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects");
}

export async function removeProjectMember(projectId: string, userId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects");
}

export async function addProjectLink(projectId: string, formData: FormData) {
  const url = String(formData.get("url") ?? "").trim();
  if (!url) {
    throw new Error("La URL es obligatoria.");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("project_links").insert({
    project_id: projectId,
    url,
    label: nullable(formData.get("label")),
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function removeProjectLink(linkId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("project_links").delete().eq("id", linkId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function uploadProjectAttachment(projectId: string, formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Selecciona una imagen para subir.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
  const path = `${projectId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .upload(path, file, { contentType: file.type || undefined });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { error } = await supabase.from("project_attachments").insert({
    project_id: projectId,
    storage_path: path,
    label: nullable(formData.get("label")),
    created_by: user.id,
  });

  if (error) {
    await supabase.storage.from(ATTACHMENTS_BUCKET).remove([path]);
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function deleteProjectAttachment(
  attachmentId: string,
  storagePath: string,
  projectId: string
) {
  const supabase = await createClient();

  const { error: storageError } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .remove([storagePath]);

  if (storageError) {
    throw new Error(storageError.message);
  }

  const { error } = await supabase.from("project_attachments").delete().eq("id", attachmentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}
