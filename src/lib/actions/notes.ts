"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createNote(content: string, taggedUserIds: string[] = []) {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("La nota no puede estar vacía.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { data: note, error } = await supabase
    .from("notes")
    .insert({ content: trimmed, created_by: user.id })
    .select("id")
    .single();

  if (error || !note) {
    throw new Error(error?.message ?? "No se pudo crear la nota.");
  }

  // Las menciones "@Nombre" escritas al capturar ya etiquetan al miembro
  // (misma tabla que usa "Etiquetar miembros" desde el menú de la nota).
  const uniqueTaggedIds = [...new Set(taggedUserIds)];
  if (uniqueTaggedIds.length > 0) {
    const { error: tagError } = await supabase.from("note_tagged_members").insert(
      uniqueTaggedIds.map((userId) => ({
        note_id: note.id,
        user_id: userId,
        tagged_by: user.id,
      }))
    );
    if (tagError) {
      throw new Error(tagError.message);
    }
  }

  revalidatePath("/tools");
}

export async function updateNoteContent(noteId: string, content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("La nota no puede estar vacía.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("notes")
    .update({ content: trimmed })
    .eq("id", noteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/tools");
}

export async function associateNoteProject(noteId: string, projectId: string | null) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notes")
    .update({ project_id: projectId })
    .eq("id", noteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/tools");
}

export async function convertNoteToTask(noteId: string, projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { data: note, error: fetchError } = await supabase
    .from("notes")
    .select("content, converted_task_id")
    .eq("id", noteId)
    .single();

  if (fetchError || !note) {
    throw new Error(fetchError?.message ?? "Nota no encontrada.");
  }
  if (note.converted_task_id) {
    throw new Error("Esta nota ya fue convertida en tarea.");
  }

  // La primera línea es el título de la tarea (acotado a 200 caracteres);
  // el resto del texto pasa a la descripción, sin perder contenido.
  const [firstLine, ...rest] = note.content.split("\n");
  const title = firstLine.trim().slice(0, 200) || "Nota sin título";
  const description = rest.join("\n").trim();

  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .insert({
      project_id: projectId,
      title,
      description: description || null,
      author_id: user.id,
    })
    .select("id")
    .single();

  if (taskError || !task) {
    throw new Error(taskError?.message ?? "No se pudo crear la tarea.");
  }

  const { error: noteError } = await supabase
    .from("notes")
    .update({ converted_task_id: task.id, project_id: projectId })
    .eq("id", noteId);

  if (noteError) {
    throw new Error(noteError.message);
  }

  revalidatePath("/tools");
  revalidatePath(`/projects/${projectId}`);
  return { taskId: task.id as string };
}

export async function toggleNotePriority(noteId: string, priority: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notes")
    .update({ is_priority: priority })
    .eq("id", noteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/tools");
  revalidatePath("/home");
}

export async function tagNoteMember(noteId: string, userId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autenticado.");
  }

  const { error } = await supabase
    .from("note_tagged_members")
    .insert({ note_id: noteId, user_id: userId, tagged_by: user.id });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/tools");
}

export async function untagNoteMember(noteId: string, userId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("note_tagged_members")
    .delete()
    .eq("note_id", noteId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/tools");
}

export async function deleteNote(noteId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("notes").delete().eq("id", noteId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/tools");
}
