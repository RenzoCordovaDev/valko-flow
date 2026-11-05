"use client";

import { LogOut } from "lucide-react";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenu({
  userLabel,
  onSignOut,
}: {
  userLabel: string;
  onSignOut: () => void;
}) {
  const initial = userLabel.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<button type="button" aria-label="Menú de usuario" />}
      >
        <Avatar>
          <AvatarFallback className="bg-brand/20 text-rail-icon-active">
            {initial}
          </AvatarFallback>
          <AvatarBadge className="bg-status-completed ring-rail-bg" />
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" className="min-w-48">
        <p className="truncate px-1.5 py-1 text-xs font-medium text-muted-foreground">
          {userLabel}
        </p>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onSignOut}>
          <LogOut className="size-4" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
