"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

function MoonIcon({ className, gradId }: { className?: string; gradId: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="19" x2="19" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="48%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      <path
        d="M19.2 14.3A7.8 7.8 0 0 1 9.7 4.8a.6.6 0 0 0-.77-.73A8.6 8.6 0 1 0 19.93 15.07a.6.6 0 0 0-.73-.77Z"
        fill={`url(#${gradId})`}
        stroke="#ea580c"
        strokeOpacity="0.28"
        strokeWidth="0.6"
        strokeLinejoin="round"
        transform="rotate(-14 12 12)"
      />
      <g transform="rotate(-14 12 12)" fill="#ea580c" fillOpacity="0.22">
        <circle cx="9.2" cy="14.9" r="1.25" />
        <circle cx="13.2" cy="16.4" r="0.9" />
        <circle cx="7.4" cy="11.3" r="0.7" />
      </g>
    </svg>
  );
}

function SunIcon({
  className,
  raysId,
  coreId,
}: {
  className?: string;
  raysId: string;
  coreId: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={raysId} x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
        <radialGradient id={coreId} cx="42%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>
      {/* Soft scalloped 12-point outer flare */}
      <path
        d="M12 2.4l1.55 2.02 2.52-.35.63 2.47 2.43.8-.55 2.5 1.9 1.66-1.9 1.66.55 2.5-2.43.8-.63 2.47-2.52-.35L12 21.6l-1.55-2.02-2.52.35-.63-2.47-2.43-.8.55-2.5L3.52 12l1.9-1.66-.55-2.5 2.43-.8.63-2.47 2.52.35L12 2.4Z"
        fill={`url(#${raysId})`}
      />
      {/* Smooth warm golden core */}
      <circle cx="12" cy="12" r="5.6" fill={`url(#${coreId})`} />
      <circle
        cx="12"
        cy="12"
        r="5.6"
        stroke="#ea580c"
        strokeOpacity="0.22"
        strokeWidth="0.6"
      />
    </svg>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const uid = React.useId().replace(/:/g, "");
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
          "h-9 w-9 shrink-0 rounded-full border border-border-subtle bg-bg-secondary",
          className
        )}
      />
    );
  }

  const activeTheme = resolvedTheme ?? theme ?? "dark";
  const isDark = activeTheme === "dark";
  const nextTheme = isDark ? "light" : "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => applyTheme(nextTheme)}
      aria-label={label}
      title={label}
      className={cn(
        "group relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-main",
        isDark
          ? "border-white/14 bg-[#1c2333] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-amber-300/40 hover:bg-[#232c40]"
          : "border-[#f59e0b]/70 bg-[#fff5e4] shadow-[0_1px_6px_rgba(245,158,11,0.2)] hover:border-[#f59e0b] hover:bg-[#ffecd1]",
        className
      )}
    >
      <span className="relative h-5 w-5">
        <MoonIcon
          gradId={`pf-moon-${uid}`}
          className={cn(
            "absolute inset-0 h-5 w-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-[0_0_5px_rgba(251,191,36,0.4)]",
            isDark
              ? "rotate-0 scale-100 opacity-100 group-hover:scale-110 group-hover:-rotate-6"
              : "rotate-90 scale-50 opacity-0"
          )}
        />
        <SunIcon
          raysId={`pf-sun-rays-${uid}`}
          coreId={`pf-sun-core-${uid}`}
          className={cn(
            "absolute inset-0 h-5 w-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-[0_0_4px_rgba(249,115,22,0.28)]",
            !isDark
              ? "rotate-0 scale-100 opacity-100 group-hover:scale-110 group-hover:rotate-12"
              : "-rotate-90 scale-50 opacity-0"
          )}
        />
      </span>
    </button>
  );
}
