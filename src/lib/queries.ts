// Strings de `select` compartidos entre el fetch inicial en el servidor y
// los refetch puntuales que dispara el realtime en el cliente, para que
// ambos devuelvan exactamente la misma forma de datos (TaskWithRelations /
// NoteWithProject) y no se desincronicen con el tiempo.

export const TASK_SELECT =
  "*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, avatar_url), author:profiles!tasks_author_id_fkey(id, full_name, email, avatar_url), task_links(*), task_tagged_members(user_id, tagged_by, tagged_at, profile:profiles!task_tagged_members_user_id_fkey(id, full_name, email, avatar_url)), task_checklist_items(id, task_id, content, is_done, created_at)";

export const NOTE_SELECT =
  "id, content, project_id, converted_task_id, created_by, created_at, updated_at, is_priority, project:projects(id, name, icon, color), note_tagged_members(user_id, tagged_by, tagged_at, profile:profiles!note_tagged_members_user_id_fkey(id, full_name, email, avatar_url))";
