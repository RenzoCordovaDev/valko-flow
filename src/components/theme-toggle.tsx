"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "cn";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- required to avoid SSR/CSR theme mismatch
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5">
      <button
        type="button"
        aria-label="Activar tema claro"
        aria-pressed={mounted && !isDark}
        onClick={() => setTheme("light")}
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-text-muted transition-colors",
          mounted && !isDark && "bg-brand-subtle text-brand-pressed"
        )}
      >
        <Sun className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label="Activar tema oscuro"
        aria-pressed={isDark}
        onClick={() => setTheme("dark")}
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-text-muted transition-colors",
          isDark && "bg-brand-subtle text-brand-pressed"
        )}
      >
        <Moon className="size-3.5" />
      </button>
    </div>
  );
}
