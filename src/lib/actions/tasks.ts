"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TaskCriticality, TaskPriority, TaskStatus } from "@/lib/types";

function nullable(value: FormDataEntryValue | null) {
  const str = String(value ?? "").trim();
  return str.length ? str : null;
}

export async function createTask(projectId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    throw new Error("El título de la tarea es obligatorio.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      project_id: projectId,
      title,
      description: nullable(formData.get("description")),
      status: (formData.get("status") as TaskStatus) || "new",
      priority: (formData.get("priority") as TaskPriority) || "medium",
      criticality: (formData.get("criticality") as TaskCriticality) || "medium",
      assignee_id: nullable(formData.get("assignee_id")),
      author_id: user.id,
      start_date: nullable(formData.get("start_date")),
      due_date: nullable(formData.get("due_date")),
      commitment_date: nullable(formData.get("commitment_date")),
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
  return { id: data.id as string };
}

export async function updateTaskStatus(
  taskId: string,
  projectId: string,
  status: TaskStatus
) {
  const supabase = await createClient();
  const finished_at = status === "completed" ? new Date().toISOString() : null;

  const { error } = await supabase
    .from("tasks")
    .update({ status, finished_at })
    .eq("id", taskId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function updateTask(
  taskId: string,
  projectId: string,
  formData: FormData
) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    throw new Error("El título de la tarea es obligatorio.");
  }

  const supabase = await createClient();
  const status = formData.get("status") as TaskStatus;

  const { error } = await supabase
    .from("tasks")
    .update({
      title,
      description: nullable(formData.get("description")),
      status,
      priority: formData.get("priority") as TaskPriority,
      criticality: formData.get("criticality") as TaskCriticality,
      assignee_id: nullable(formData.get("assignee_id")),
      start_date: nullable(formData.get("start_date")),
      due_date: nullable(formData.get("due_date")),
      commitment_date: nullable(formData.get("commitment_date")),
      finished_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", taskId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function deleteTask(taskId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function addTaskLink(
  taskId: string,
  projectId: string,
  formData: FormData
) {
  const url = String(formData.get("url") ?? "").trim();
  if (!url) {
    throw new Error("La URL es obligatoria.");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("task_links").insert({
    task_id: taskId,
    url,
    label: nullable(formData.get("label")),
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function updateTaskLink(
  linkId: string,
  projectId: string,
  formData: FormData
) {
  const url = String(formData.get("url") ?? "").trim();
  if (!url) {
    throw new Error("La URL es obligatoria.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("task_links")
    .update({ url, label: nullable(formData.get("label")) })
    .eq("id", linkId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function removeTaskLink(
  linkId: string,
  projectId: string
) {
  const supabase = await createClient();
  const { error } = await supabase.from("task_links").delete().eq("id", linkId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function addChecklistItem(taskId: string, projectId: string, content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("El ítem no puede estar vacío.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("task_checklist_items")
    .insert({ task_id: taskId, content: trimmed });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function toggleChecklistItem(itemId: string, projectId: string, isDone: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("task_checklist_items")
    .update({ is_done: isDone })
    .eq("id", itemId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function updateChecklistItemContent(itemId: string, projectId: string, content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("El ítem no puede estar vacío.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("task_checklist_items")
    .update({ content: trimmed })
    .eq("id", itemId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function removeChecklistItem(itemId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("task_checklist_items").delete().eq("id", itemId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function addTaskComment(taskId: string, projectId: string, content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("El comentario no puede estar vacío.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { error } = await supabase
    .from("task_comments")
    .insert({ task_id: taskId, author_id: user.id, content: trimmed });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function removeTaskComment(commentId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("task_comments").delete().eq("id", commentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function tagTaskMember(taskId: string, projectId: string, userId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { error } = await supabase
    .from("task_tagged_members")
    .insert({ task_id: taskId, user_id: userId, tagged_by: user.id });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}

export async function untagTaskMember(taskId: string, projectId: string, userId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("task_tagged_members")
    .delete()
    .eq("task_id", taskId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/projects/${projectId}`);
}
