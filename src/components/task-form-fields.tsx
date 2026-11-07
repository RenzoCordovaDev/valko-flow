import { useState } from "react";
import { CalendarCheck, CalendarDays, Flag, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberCombobox } from "@/components/member-picker";
import { STATUS_CLASSES } from "@/components/status-badge";
import { PRIORITY_CLASSES } from "@/components/priority-badge";
import { CRITICALITY_CLASSES } from "@/components/criticality-badge";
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
import { cn } from "cn";

// Convierte cada select en un selector con el mismo color que su badge de
// solo-lectura (punto + fondo tintado), en vez del <select> plano genérico.
function ColoredSelectTrigger({
  id,
  colorClass,
  className,
}: {
  id: string;
  colorClass: string;
  className?: string;
}) {
  return (
    <SelectTrigger id={id} className={cn("w-full rounded-full border px-3", colorClass, className)}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: "currentColor" }} />
      <SelectValue />
    </SelectTrigger>
  );
}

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
          <Select
            name="status"
            items={statusLabels}
            value={status}
            onValueChange={(value) => setStatus(value as TaskStatus)}
          >
            <ColoredSelectTrigger id="status" colorClass={STATUS_CLASSES[status]} />
            <SelectContent>
              {TASK_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {statusLabels[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priority">Prioridad</Label>
          <Select
            name="priority"
            items={PRIORITY_LABELS}
            value={priority}
            onValueChange={(value) => setPriority(value as TaskPriority)}
          >
            <ColoredSelectTrigger id="priority" colorClass={PRIORITY_CLASSES[priority]} />
            <SelectContent>
              {TASK_PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="criticality">Criticidad</Label>
          <Select
            name="criticality"
            items={CRITICALITY_LABELS}
            value={criticality}
            onValueChange={(value) => setCriticality(value as TaskCriticality)}
          >
            <ColoredSelectTrigger id="criticality" colorClass={CRITICALITY_CLASSES[criticality]} />
            <SelectContent>
              {TASK_CRITICALITIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CRITICALITY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
