"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  function applyTheme(next: "light" | "dark") {
    const root = document.documentElement;
    root.classList.toggle("dark", next === "dark");
    root.style.colorScheme = next;
    try {
      window.localStorage.setItem("projectfolio-theme", next);
    } catch {
      // Ignore storage errors in restricted iframes
    }
    setTheme(next);
  }

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "inline-flex h-9 w-[72px] shrink-0 items-center rounded-lg border border-border-subtle bg-bg-secondary p-1",
          className
        )}
      />
    );
  }

  const activeTheme = resolvedTheme ?? theme ?? "dark";
  const isDark = activeTheme === "dark";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-lg border border-border-main bg-bg-secondary p-0.5",
        className
      )}
    >
      <button
        type="button"
        onClick={() => applyTheme("light")}
        aria-label="Light mode"
        aria-pressed={!isDark}
        title="Light mode"
        className={cn(
          "inline-flex h-7.5 w-8 items-center justify-center rounded-md transition-colors duration-150 cursor-pointer",
          !isDark
            ? "bg-bg-card text-accent-sky shadow-sm"
            : "text-text-subtle hover:text-text-main"
        )}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => applyTheme("dark")}
        aria-label="Dark mode"
        aria-pressed={isDark}
        title="Dark mode"
        className={cn(
          "inline-flex h-7.5 w-8 items-center justify-center rounded-md transition-colors duration-150 cursor-pointer",
          isDark
            ? "bg-bg-elevated text-accent shadow-sm"
            : "text-text-subtle hover:text-text-main"
        )}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
