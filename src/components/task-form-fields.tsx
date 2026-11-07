import { useState } from "react";
import { CalendarCheck, CalendarDays, Flag, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ValueSelect } from "@/components/value-select";
import { MemberCombobox } from "@/components/member-picker";
import { STATUS_CLASSES } from "@/components/status-badge";
import { PRIORITY_CLASSES, PRIORITY_DOT_CLASSES } from "@/components/priority-badge";
import { CRITICALITY_CLASSES, CRITICALITY_DOT_CLASSES } from "@/components/criticality-badge";
import { STATUS_ACCENT_BG } from "@/lib/status-colors";
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_CRITICALITIES,
  STATUS_LABELS,
  PRIORITY_LABELS,
  CRITICALITY_LABELS,
  type TaskCriticality,
  type TaskPriority,
  type TaskStatus,
  type Profile,
  type Task,
} from "@/lib/types";

function DateField({
  icon: Icon,
  label,
  name,
  defaultValue,
}: {
  icon: LucideIcon;
  label: string;
  name: string;
  defaultValue?: string | null;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-secondary/50 px-3 py-2">
      <Label htmlFor={name} className="flex items-center gap-1.5 text-caption text-text-muted">
        <Icon className="size-3.5" />
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type="date"
        defaultValue={defaultValue ?? ""}
        className="h-7 border-none bg-transparent p-0 text-small shadow-none focus-visible:ring-0"
      />
    </div>
  );
}

export function TaskFormFields({
  projectId,
  assigneeProfile = null,
  defaultValues,
  statusLabels = STATUS_LABELS,
}: {
  projectId: string;
  // Perfil ya conocido del responsable actual (viene de un join
  // existente, p. ej. task.assignee); evita otra consulta solo para
  // mostrar el valor por defecto del buscador.
  assigneeProfile?: Profile | null;
  defaultValues?: Partial<Task>;
  // Permite mostrar las etiquetas de estado renombradas por el proyecto.
  statusLabels?: Record<string, string>;
}) {
  const [status, setStatus] = useState<TaskStatus>(defaultValues?.status ?? "new");
  const [priority, setPriority] = useState<TaskPriority>(defaultValues?.priority ?? "medium");
  const [criticality, setCriticality] = useState<TaskCriticality>(
    defaultValues?.criticality ?? "medium"
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Título</Label>
        <Input id="title" name="title" required defaultValue={defaultValues?.title ?? ""} autoFocus />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Descripción</Label>
        <Textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={defaultValues?.description ?? ""}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">Estado</Label>
          <ValueSelect
            id="status"
            name="status"
            value={status}
            onValueChange={(value) => setStatus(value as TaskStatus)}
            triggerClassName={STATUS_CLASSES[status]}
            options={TASK_STATUSES.map((s) => ({
              value: s,
              label: statusLabels[s],
              dotClassName: STATUS_ACCENT_BG[s],
            }))}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priority">Prioridad</Label>
          <ValueSelect
            id="priority"
            name="priority"
            value={priority}
            onValueChange={(value) => setPriority(value as TaskPriority)}
            triggerClassName={PRIORITY_CLASSES[priority]}
            options={TASK_PRIORITIES.map((p) => ({
              value: p,
              label: PRIORITY_LABELS[p],
              dotClassName: PRIORITY_DOT_CLASSES[p],
            }))}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="criticality">Criticidad</Label>
          <ValueSelect
            id="criticality"
            name="criticality"
            value={criticality}
            onValueChange={(value) => setCriticality(value as TaskCriticality)}
            triggerClassName={CRITICALITY_CLASSES[criticality]}
            options={TASK_CRITICALITIES.map((c) => ({
              value: c,
              label: CRITICALITY_LABELS[c],
              dotClassName: CRITICALITY_DOT_CLASSES[c],
            }))}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="assignee_id">Responsable</Label>
        <MemberCombobox
          name="assignee_id"
          initialProfile={assigneeProfile}
          defaultValue={defaultValues?.assignee_id}
          scope={{ projectId }}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <DateField
            icon={CalendarDays}
            label="Fecha inicio"
            name="start_date"
            defaultValue={defaultValues?.start_date}
          />
          <DateField
            icon={CalendarCheck}
            label="Fecha fin"
            name="due_date"
            defaultValue={defaultValues?.due_date}
          />
        </div>
        <DateField
          icon={Flag}
          label="Fecha compromiso"
          name="commitment_date"
          defaultValue={defaultValues?.commitment_date}
        />
      </div>
    </div>
  );
}
