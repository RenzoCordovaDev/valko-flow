import { createClient } from "@/lib/supabase/server";
import { NotesList, type NoteWithProject } from "@/components/notes/notes-list";
import { QuickCaptureForm } from "@/components/notes/quick-capture-form";

export default async function ToolsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: notes }, { data: projects }, { data: profiles }] = await Promise.all([
    supabase
      .from("notes")
      .select(
        "id, content, project_id, converted_task_id, created_by, created_at, updated_at, project:projects(id, name, icon, color), note_tagged_members(user_id, tagged_by, tagged_at, profile:profiles!note_tagged_members_user_id_fkey(id, full_name, email, avatar_url))"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("projects")
      .select("id, name, icon, color")
      .eq("is_archived", false)
      .order("name", { ascending: true }),
    supabase.from("profiles").select("id, full_name, email, avatar_url").order("full_name"),
  ]);

  return (
    <div className="flex flex-col gap-6 p-6 sm:p-8">
      <div>
        <h1 className="text-h1 text-text-primary">Herramientas</h1>
        <p className="text-body text-text-secondary">
          Notas rápidas para capturar ideas sin perder tiempo. Asócialas a un proyecto o
          conviértelas en tareas cuando estén listas.
        </p>
      </div>

      <QuickCaptureForm profiles={profiles ?? []} />

      <NotesList
        notes={(notes as unknown as NoteWithProject[]) ?? []}
        projects={projects ?? []}
        profiles={profiles ?? []}
        currentUserId={user?.id ?? ""}
      />
    </div>
  );
}
