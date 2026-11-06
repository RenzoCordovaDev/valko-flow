"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { randomProjectVisual } from "@/lib/project-visuals";
import { TASK_STATUSES, type StatusLabels, type TaskStatus } from "@/lib/types";

function nullable(value: FormDataEntryValue | null) {
  const str = String(value ?? "").trim();
  return str.length ? str : null;
}

export async function createProject(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    throw new Error("El nombre del proyecto es obligatorio.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  // Si el usuario no eligió ícono/color, se sortean una sola vez aquí y
  // quedan guardados (no se vuelven a recalcular en cada carga).
  const random = randomProjectVisual();
  const icon = nullable(formData.get("icon")) ?? random.iconKey;
  const color = nullable(formData.get("color")) ?? random.colorKey;
  const isPinned = formData.get("is_pinned") === "on";

  const { data: lastPosition } = await supabase
    .from("projects")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("projects")
    .insert({
      name,
      description: description || null,
      created_by: user.id,
      icon,
      color,
      is_pinned: isPinned,
      position: (lastPosition?.position ?? -1) + 1,
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
  return { id: data.id as string };
}

export async function updateProject(projectId: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    throw new Error("El nombre del proyecto es obligatorio.");
  }

  const icon = nullable(formData.get("icon"));
  const color = nullable(formData.get("color"));
  const isPinned = formData.get("is_pinned") === "on";

  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({
      name,
      description: description || null,
      icon,
      color,
      is_pinned: isPinned,
    })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}

export async function deleteProject(projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("projects").delete().eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
}

export async function updateProjectStatus(projectId: string, status: TaskStatus) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ status })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
}

export async function toggleProjectPin(projectId: string, pinned: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ is_pinned: pinned })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
}

export async function toggleProjectPriority(projectId: string, priority: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ is_priority: priority })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
  revalidatePath("/home");
}

export async function duplicateProject(projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { data: original, error: fetchError } = await supabase
    .from("projects")
    .select("name, description, icon, color")
    .eq("id", projectId)
    .single();

  if (fetchError || !original) {
    throw new Error(fetchError?.message ?? "Proyecto no encontrado.");
  }

  const { data: lastPosition } = await supabase
    .from("projects")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Duplica solo los datos propios del proyecto (no sus tareas): es una
  // copia para empezar de nuevo, no un clon completo del trabajo hecho.
  const { error } = await supabase.from("projects").insert({
    name: `${original.name} (copia)`,
    description: original.description,
    icon: original.icon,
    color: original.color,
    created_by: user.id,
    position: (lastPosition?.position ?? -1) + 1,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
}

export async function setProjectArchived(projectId: string, archived: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ is_archived: archived })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
}

export async function updateProjectStatusLabels(projectId: string, formData: FormData) {
  const labels: StatusLabels = {};
  for (const status of TASK_STATUSES) {
    const value = String(formData.get(status) ?? "").trim();
    if (value) labels[status] = value;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ status_labels: labels })
    .eq("id", projectId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}

export async function reorderProjects(orderedIds: string[]) {
  const supabase = await createClient();
  const { error } = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("projects").update({ position: index }).eq("id", id)
    )
  ).then((results) => {
    const failed = results.find((r) => r.error);
    return { error: failed?.error ?? null };
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/projects");
}
