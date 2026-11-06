import { createClient } from "@/lib/supabase/server";
import { NotesList, type NoteWithProject } from "@/components/notes/notes-list";
import { QuickCaptureForm } from "@/components/notes/quick-capture-form";
import { NOTE_SELECT } from "@/lib/queries";

export default async function ToolsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: notes }, { data: projects }] = await Promise.all([
    supabase
      .from("notes")
      .select(NOTE_SELECT)
      .order("created_at", { ascending: false }),
    supabase
      .from("projects")
      .select("id, name, icon, color")
      .eq("is_archived", false)
      .order("name", { ascending: true }),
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

      <QuickCaptureForm />

      <NotesList
        notes={(notes as unknown as NoteWithProject[]) ?? []}
        projects={projects ?? []}
        currentUserId={user?.id ?? ""}
      />
    </div>
  );
}
