"use client";

import { useState } from "react";
import { es } from "date-fns/locale";
import type { LucideIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "cn";

function parseDateOnly(value: string) {
  return new Date(value + "T00:00:00");
}

function toISODate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Reemplaza el <input type="date"> nativo: mismo patrón que ValueSelect
// (trigger propio + Popover), pero con un calendario visual en vez de un
// menú de valores.
export function DatePickerField({
  icon: Icon,
  label,
  name,
  defaultValue,
  className,
}: {
  icon: LucideIcon;
  label: string;
  name: string;
  defaultValue?: string | null;
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const selected = value ? parseDateOnly(value) : undefined;
  const displayValue = selected
    ? selected.toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" })
    : "Sin definir";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <input type="hidden" name={name} value={value} />
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "flex flex-col gap-1.5 rounded-xl border border-border bg-surface-secondary/50 px-3 py-2 text-left transition-colors hover:border-border-strong",
              className
            )}
          />
        }
      >
        <span className="flex items-center gap-1.5 text-caption text-text-muted">
          <Icon className="size-3.5" />
          {label}
        </span>
        <span
          className={cn(
            "truncate text-small font-medium",
            value ? "text-text-primary" : "text-text-muted"
          )}
        >
          {displayValue}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-0 p-2">
        <Calendar
          mode="single"
          locale={es}
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            setValue(date ? toISODate(date) : "");
            setOpen(false);
          }}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              setOpen(false);
            }}
            className="w-full rounded-md px-2 py-1.5 text-center text-small text-text-muted transition-colors hover:bg-surface-secondary hover:text-priority-urgent"
          >
            Quitar fecha
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
