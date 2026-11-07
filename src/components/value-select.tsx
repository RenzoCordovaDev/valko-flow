"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "cn";

export interface ValueSelectOption {
  value: string;
  label: string;
  // Color sólido del punto en la lista (p. ej. "bg-priority-high").
  dotClassName: string;
}

// Reemplaza el <select> genérico para Estado/Prioridad/Criticidad: el
// trigger es una pastilla de color (igual que el badge de solo lectura) y
// el menú muestra el punto de color de cada opción, no solo su texto, para
// que el color siga siendo la referencia principal también al elegir.
export function ValueSelect({
  id,
  name,
  value,
  onValueChange,
  options,
  triggerClassName,
}: {
  id?: string;
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  options: ValueSelectOption[];
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <input type="hidden" name={name} value={value} />
      <PopoverTrigger
        render={
          <button
            type="button"
            id={id}
            className={cn(
              "flex h-9 w-full items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50",
              triggerClassName
            )}
          />
        }
      >
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: "currentColor" }}
          aria-hidden="true"
        />
        <span className="flex-1 truncate text-left">{current?.label}</span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 opacity-60 transition-transform",
            open && "rotate-180"
          )}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 gap-0.5 p-1.5">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onValueChange(option.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-secondary",
                selected && "bg-surface-secondary"
              )}
            >
              <span
                className={cn("size-2 shrink-0 rounded-full", option.dotClassName)}
                aria-hidden="true"
              />
              <span className="flex-1 truncate text-text-primary">{option.label}</span>
              {selected && <Check className="size-3.5 shrink-0 text-brand" />}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
