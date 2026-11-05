import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TaskBoard } from "@/components/task-board";
import { TrackProjectVisit } from "@/components/track-project-visit";
import { ProjectSettingsTrigger } from "@/components/project-settings-trigger";
import type { Project, StatusLabels, TaskWithRelations } from "@/lib/types";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    { data: project },
    { data: tasks },
    { data: profiles },
    { data: members },
    { data: links },
    { data: attachments },
  ] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).single(),
    supabase
      .from("tasks")
      .select(
        "*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, avatar_url), author:profiles!tasks_author_id_fkey(id, full_name, email, avatar_url), task_links(*), task_tagged_members(user_id, tagged_by, tagged_at, profile:profiles!task_tagged_members_user_id_fkey(id, full_name, email, avatar_url))"
      )
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email, avatar_url").order("full_name"),
    supabase.from("project_members").select("user_id, role, joined_at").eq("project_id", id),
    supabase
      .from("project_links")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_attachments")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!project) {
    notFound();
  }

  const typedProject: Project = {
    ...project,
    status_labels: (project.status_labels as StatusLabels) ?? {},
  };

  const attachmentsWithUrl = (attachments ?? []).map((a) => ({
    id: a.id,
    storage_path: a.storage_path,
    label: a.label,
    url: supabase.storage.from("project-attachments").getPublicUrl(a.storage_path).data
      .publicUrl,
  }));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-col gap-1 px-6 pb-2 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/projects"
            className="flex w-fit items-center gap-1.5 text-small text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="size-3.5" />
            Proyectos
          </Link>
          <ProjectSettingsTrigger
            project={typedProject}
            profiles={profiles ?? []}
            memberIds={(members ?? []).map((m) => m.user_id)}
            links={links ?? []}
            attachments={attachmentsWithUrl}
          />
        </div>
        <h1 className="text-h1 text-text-primary">{project.name}</h1>
        {project.description && (
          <p className="text-body text-text-secondary">{project.description}</p>
        )}
      </div>

      <TaskBoard
        projectId={id}
        tasks={(tasks as unknown as TaskWithRelations[]) ?? []}
        profiles={profiles ?? []}
        statusLabels={typedProject.status_labels}
      />
      <TrackProjectVisit projectId={id} name={project.name} />
    </div>
  );
}
