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
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  TASK_CRITICALITIES,
  STATUS_LABELS,
  PRIORITY_LABELS,
  CRITICALITY_LABELS,
  type Profile,
  type Task,
} from "@/lib/types";

export function TaskFormFields({
  profiles,
  defaultValues,
  statusLabels = STATUS_LABELS,
}: {
  profiles: Profile[];
  defaultValues?: Partial<Task>;
  // Permite mostrar las etiquetas de estado renombradas por el proyecto.
  statusLabels?: Record<string, string>;
}) {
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
            defaultValue={defaultValues?.status ?? "new"}
          >
            <SelectTrigger id="status" className="w-full">
              <SelectValue />
            </SelectTrigger>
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
            defaultValue={defaultValues?.priority ?? "medium"}
          >
            <SelectTrigger id="priority" className="w-full">
              <SelectValue />
            </SelectTrigger>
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
            defaultValue={defaultValues?.criticality ?? "medium"}
          >
            <SelectTrigger id="criticality" className="w-full">
              <SelectValue />
            </SelectTrigger>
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
        <Select
          name="assignee_id"
          items={Object.fromEntries(
            profiles.map((p) => [p.id, p.full_name || p.email || p.id])
          )}
          defaultValue={defaultValues?.assignee_id ?? undefined}
        >
          <SelectTrigger id="assignee_id" className="w-full">
            <SelectValue placeholder="Sin asignar" />
          </SelectTrigger>
          <SelectContent>
            {profiles.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.full_name || p.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="start_date">Fecha inicio</Label>
          <Input
            id="start_date"
            name="start_date"
            type="date"
            defaultValue={defaultValues?.start_date ?? ""}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="due_date">Fecha fin</Label>
          <Input
            id="due_date"
            name="due_date"
            type="date"
            defaultValue={defaultValues?.due_date ?? ""}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="commitment_date">Fecha compromiso</Label>
          <Input
            id="commitment_date"
            name="commitment_date"
            type="date"
            defaultValue={defaultValues?.commitment_date ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
