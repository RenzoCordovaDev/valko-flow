"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ProjectSettingsSheet,
  type ProjectAttachmentWithUrl,
} from "@/components/project-settings-sheet";
import type { Profile, Project, ProjectLink } from "@/lib/types";

export function ProjectSettingsTrigger({
  project,
  initialMembers,
  links,
  attachments,
}: {
  project: Project;
  initialMembers: Profile[];
  links: ProjectLink[];
  attachments: ProjectAttachmentWithUrl[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Settings className="size-3.5" />
        Configurar
      </Button>
      <ProjectSettingsSheet
        project={project}
        initialMembers={initialMembers}
        links={links}
        attachments={attachments}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
