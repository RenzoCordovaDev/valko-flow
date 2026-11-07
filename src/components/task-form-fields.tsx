import { useState } from "react";
import { CalendarCheck, CalendarDays, Flag } from "lucide-react";
import { Label } from "@/components/ui/label";
import { ValueSelect } from "@/components/value-select";
import { DatePickerField } from "@/components/date-picker-field";
import { MemberCombobox } from "@/components/member-picker";
import { TitleField, DescriptionField } from "@/components/task-text-fields";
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

// Fila Estado/Prioridad/Criticidad: la comparten TaskFormFields (editar) y
// NewTaskDialog (crear), que tienen layouts distintos alrededor pero el
// mismo grupo de campos — así no se duplica la lógica de cada ValueSelect.
export function TaskClassificationFields({
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  criticality,
  onCriticalityChange,
  statusLabels = STATUS_LABELS,
}: {
  status: TaskStatus;
  onStatusChange: (value: TaskStatus) => void;
  priority: TaskPriority;
  onPriorityChange: (value: TaskPriority) => void;
  criticality: TaskCriticality;
  onCriticalityChange: (value: TaskCriticality) => void;
  statusLabels?: Record<string, string>;
}) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="status">Estado</Label>
        <ValueSelect
          id="status"
          name="status"
          value={status}
          onValueChange={(value) => onStatusChange(value as TaskStatus)}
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
          onValueChange={(value) => onPriorityChange(value as TaskPriority)}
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
          onValueChange={(value) => onCriticalityChange(value as TaskCriticality)}
          triggerClassName={CRITICALITY_CLASSES[criticality]}
          options={TASK_CRITICALITIES.map((c) => ({
            value: c,
            label: CRITICALITY_LABELS[c],
            dotClassName: CRITICALITY_DOT_CLASSES[c],
          }))}
        />
      </div>
    </div>
  );
}

// Fila de las 3 fechas: también compartida entre editar y crear.
export function TaskPlanningFields({
  startDate,
  dueDate,
  commitmentDate,
}: {
  startDate?: string | null;
  dueDate?: string | null;
  commitmentDate?: string | null;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <DatePickerField
        icon={CalendarDays}
        label="Fecha inicio"
        name="start_date"
        defaultValue={startDate}
        className="w-full max-w-56"
      />
      <DatePickerField
        icon={CalendarCheck}
        label="Fecha fin"
        name="due_date"
        defaultValue={dueDate}
        className="w-full max-w-56"
      />
      <DatePickerField
        icon={Flag}
        label="Fecha compromiso"
        name="commitment_date"
        defaultValue={commitmentDate}
        className="w-full max-w-56"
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
      <TitleField defaultValue={defaultValues?.title ?? ""} />
      <DescriptionField defaultValue={defaultValues?.description ?? ""} />

      <TaskClassificationFields
        status={status}
        onStatusChange={setStatus}
        priority={priority}
        onPriorityChange={setPriority}
        criticality={criticality}
        onCriticalityChange={setCriticality}
        statusLabels={statusLabels}
      />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="assignee_id">Responsable</Label>
        <MemberCombobox
          name="assignee_id"
          initialProfile={assigneeProfile}
          defaultValue={defaultValues?.assignee_id}
          scope={{ projectId }}
        />
      </div>

      <TaskPlanningFields
        startDate={defaultValues?.start_date}
        dueDate={defaultValues?.due_date}
        commitmentDate={defaultValues?.commitment_date}
      />
    </div>
  );
}
