import Link from "next/link";
import { Flame, Tag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { NoteCard } from "@/components/notes/note-card";
import type { NoteWithProject, ProjectOption } from "@/components/notes/notes-list";
import { ProjectCard } from "@/components/project-card";
import { buildProjectCardData } from "@/lib/project-card-data";
import { formatProjectActivity } from "@/lib/format-activity";

const NOTE_SELECT =
  "id, content, project_id, converted_task_id, created_by, created_at, updated_at, is_priority, project:projects(id, name, icon, color), note_tagged_members(user_id, tagged_by, tagged_at, profile:profiles!note_tagged_members_user_id_fkey(id, full_name, email, avatar_url))";

interface TaskMentionRow {
  tagged_at: string;
  task: {
    id: string;
    title: string;
    project_id: string;
    project: { name: string } | null;
  } | null;
}

interface NoteMentionRow {
  tagged_at: string;
  note: { id: string; content: string } | null;
}

type Mention =
  | { kind: "task"; taggedAt: string; title: string; projectId: string; projectName: string | null }
  | { kind: "note"; taggedAt: string; excerpt: string };

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [
    { data: priorityNotes },
    { data: priorityProjectsRaw },
    { data: projects },
    { data: profiles },
    { data: taskMentions },
    { data: noteMentions },
  ] = await Promise.all([
    supabase
      .from("notes")
      .select(NOTE_SELECT)
      .eq("created_by", user.id)
      .eq("is_priority", true)
      .is("converted_task_id", null)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("projects")
      .select(
        "id, name, description, icon, color, is_pinned, is_priority, is_archived, position, status, status_labels, created_by, created_at, updated_at, tasks(status, assignee_id, updated_at), project_members(user_id)"
      )
      .eq("is_priority", true)
      .eq("is_archived", false)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("projects")
      .select("id, name, icon, color")
      .eq("is_archived", false)
      .order("name", { ascending: true }),
    supabase.from("profiles").select("id, full_name, email, avatar_url").order("full_name"),
    supabase
      .from("task_tagged_members")
      .select("tagged_at, task:tasks(id, title, project_id, project:projects(name))")
      .eq("user_id", user.id)
      .order("tagged_at", { ascending: false })
      .limit(6),
    supabase
      .from("note_tagged_members")
      .select("tagged_at, note:notes(id, content)")
      .eq("user_id", user.id)
      .order("tagged_at", { ascending: false })
      .limit(6),
  ]);

  const notes = (priorityNotes as unknown as NoteWithProject[]) ?? [];
  const projectCards = (priorityProjectsRaw ?? []).map(buildProjectCardData);
  const projectOptions = (projects as ProjectOption[]) ?? [];

  const mentions: Mention[] = [
    ...((taskMentions as unknown as TaskMentionRow[]) ?? [])
      .filter((m) => m.task)
      .map((m) => ({
        kind: "task" as const,
        taggedAt: m.tagged_at,
        title: m.task!.title,
        projectId: m.task!.project_id,
        projectName: m.task!.project?.name ?? null,
      })),
    ...((noteMentions as unknown as NoteMentionRow[]) ?? [])
      .filter((m) => m.note)
      .map((m) => ({
        kind: "note" as const,
        taggedAt: m.tagged_at,
        excerpt: m.note!.content.split("\n")[0].slice(0, 80),
      })),
  ]
    .sort((a, b) => (a.taggedAt < b.taggedAt ? 1 : -1))
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-8 p-6 sm:p-8">
      <div>
        <h1 className="text-h1 text-text-primary">Inicio</h1>
        <p className="text-body text-text-secondary">
          Lo que marcaste como importante y lo último en que te etiquetaron.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-h3 text-text-primary">
            <Flame className="size-4 text-priority-urgent" />
            Notas importantes
          </h2>
          {notes.length > 0 && (
            <Link href="/tools" className="text-caption font-medium text-brand hover:underline">
              Ver todas en Herramientas
            </Link>
          )}
        </div>
        {notes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-text-muted">
            Marcá una nota como importante desde Herramientas para verla acá.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                projects={projectOptions}
                profiles={profiles ?? []}
                isOwner
              />
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-h3 text-text-primary">
            <Flame className="size-4 text-priority-urgent" />
            Proyectos en foco
          </h2>
          {projectCards.length > 0 && (
            <Link href="/projects" className="text-caption font-medium text-brand hover:underline">
              Ver todos en Proyectos
            </Link>
          )}
        </div>
        {projectCards.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-text-muted">
            Marcá un proyecto como foco principal para verlo acá.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projectCards.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-1.5 text-h3 text-text-primary">
          <Tag className="size-4 text-text-muted" />
          Te etiquetaron recientemente
        </h2>
        {mentions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-text-muted">
            Nadie te etiquetó todavía en una nota o tarea.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {mentions.map((m, i) => (
              <li key={i}>
                {m.kind === "task" ? (
                  <Link
                    href={`/projects/${m.projectId}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-small shadow-sm transition-colors hover:border-brand/40"
                  >
                    <span className="truncate text-text-primary">
                      Te etiquetaron en la tarea <strong>{m.title}</strong>
                      {m.projectName && (
                        <span className="text-text-muted"> · {m.projectName}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-caption text-text-muted">
                      {formatProjectActivity(new Date(m.taggedAt))}
                    </span>
                  </Link>
                ) : (
                  <Link
                    href="/tools"
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-small shadow-sm transition-colors hover:border-brand/40"
                  >
                    <span className="truncate text-text-primary">
                      Te etiquetaron en una nota:{" "}
                      <span className="text-text-muted">{m.excerpt}</span>
                    </span>
                    <span className="shrink-0 text-caption text-text-muted">
                      {formatProjectActivity(new Date(m.taggedAt))}
                    </span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
