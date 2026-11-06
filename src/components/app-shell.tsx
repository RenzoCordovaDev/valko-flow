"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Home, LayoutGrid, ListChecks, Settings, Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationsButton } from "@/components/notifications-button";
import { UserMenu } from "@/components/user-menu";

// El command palette solo importa su JS cuando realmente se usa (Ctrl/⌘+K):
// no debe pesar la carga inicial de cada página. ssr:false porque lee
// localStorage al renderizar y no tiene nada que mostrar sin interacción.
const CommandPalette = dynamic(
  () => import("@/components/command-palette").then((m) => m.CommandPalette),
  { ssr: false }
);
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "cn";

const NAV_ITEMS = [
  { href: "/home", label: "Inicio", icon: Home },
  { href: "/projects", label: "Proyectos", icon: LayoutGrid },
  { href: "/tools", label: "Herramientas", icon: Wrench },
];

const SOON_ITEMS = [
  { label: "Tareas (próximamente)", icon: ListChecks },
  { label: "Analítica (próximamente)", icon: BarChart3 },
  { label: "Configuración (próximamente)", icon: Settings },
];

export function AppShell({
  children,
  userLabel,
}: {
  children: React.ReactNode;
  userLabel: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden w-[72px] shrink-0 flex-col items-center gap-1 bg-rail-bg py-4 sm:flex">
        <Link
          href="/home"
          className="mb-4 flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-pressed text-base font-bold text-white shadow-lg shadow-brand/30"
        >
          V
        </Link>

        <nav className="flex flex-col items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger
                  render={
                    <Link
                      href={item.href}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-xl text-rail-icon transition-colors hover:bg-white/10 hover:text-rail-icon-active",
                        active && "bg-brand text-rail-icon-active hover:bg-brand"
                      )}
                    />
                  }
                >
                  <item.icon className="size-5" />
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          })}

          {SOON_ITEMS.map((item) => (
            <Tooltip key={item.label}>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    disabled
                    className="flex size-10 cursor-not-allowed items-center justify-center rounded-xl text-rail-icon/40"
                  />
                }
              >
                <item.icon className="size-5" />
              </TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          ))}
        </nav>

        <div className="flex-1" />

        <UserMenu userLabel={userLabel} onSignOut={handleSignOut} />
      </aside>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-background"
        >
          <div className="absolute -top-24 -right-16 size-96 rounded-full bg-brand/20 blur-3xl" />
          <div className="absolute top-1/3 -left-24 size-80 rounded-full bg-status-progress/15 blur-3xl" />
          <div className="absolute bottom-0 right-1/3 size-72 rounded-full bg-status-completed/15 blur-3xl" />
        </div>

        <header className="relative z-10 flex h-16 shrink-0 items-center justify-between gap-2 px-6 sm:justify-end">
          <div className="sm:hidden">
            <UserMenu userLabel={userLabel} onSignOut={handleSignOut} />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationsButton />
          </div>
        </header>
        <main className="relative z-10 min-h-0 flex-1 overflow-y-auto">
          {children}
        </main>

        <nav
          className="relative z-10 flex shrink-0 items-center justify-around border-t border-border bg-surface px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-text-muted transition-colors",
                  active && "text-brand"
                )}
              >
                <item.icon className="size-5" />
                <span className="text-caption">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <CommandPalette />
    </div>
  );
}
