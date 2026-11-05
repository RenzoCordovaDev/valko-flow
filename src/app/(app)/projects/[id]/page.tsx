import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TaskBoard } from "@/components/task-board";
import { TrackProjectVisit } from "@/components/track-project-visit";
import type { StatusLabels, TaskWithRelations } from "@/lib/types";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: project }, { data: tasks }, { data: profiles }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, description, status_labels")
      .eq("id", id)
      .single(),
    supabase
      .from("tasks")
      .select(
        "*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, avatar_url), author:profiles!tasks_author_id_fkey(id, full_name, email, avatar_url), task_links(*)"
      )
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email, avatar_url").order("full_name"),
  ]);

  if (!project) {
    notFound();
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-col gap-1 px-6 pb-2 sm:px-8">
        <Link
          href="/projects"
          className="flex w-fit items-center gap-1.5 text-small text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Proyectos
        </Link>
        <h1 className="text-h1 text-text-primary">{project.name}</h1>
        {project.description && (
          <p className="text-body text-text-secondary">{project.description}</p>
        )}
      </div>

      <TaskBoard
        projectId={id}
        tasks={(tasks as TaskWithRelations[]) ?? []}
        profiles={profiles ?? []}
        statusLabels={(project.status_labels as StatusLabels) ?? {}}
      />
      <TrackProjectVisit projectId={id} name={project.name} />
    </div>
  );
}
