"use client";

import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function NotificationsButton() {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Notificaciones" className="relative" />
        }
      >
        <Bell className="size-4" />
        <span className="absolute right-2 top-2 size-1.5 rounded-full bg-priority-urgent" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64">
        <p className="text-small text-text-secondary">No tienes notificaciones nuevas.</p>
      </PopoverContent>
    </Popover>
  );
}
