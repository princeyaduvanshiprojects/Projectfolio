"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Cpu,
  Flag,
  FolderGit2,
  LayoutDashboard,
  Shield,
  Sparkles,
  Tags,
  Users,
} from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/projects", label: "Projects", icon: FolderGit2 },
  { href: "/admin/featured", label: "Featured", icon: Sparkles },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/technologies", label: "Technologies", icon: Cpu },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex bg-bg-main">
      <aside className="hidden lg:flex lg:w-60 lg:flex-col border-r border-border-subtle bg-bg-secondary sticky top-0 h-screen">
        <div className="flex h-16 items-center justify-between px-5 border-b border-border-subtle">
          <Logo />
        </div>
        <div className="px-4 py-3">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
            <Shield className="h-3.5 w-3.5" /> Admin Console
          </div>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {ADMIN_LINKS.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent/15 text-accent"
                    : "text-text-muted hover:bg-surface-hover hover:text-text-main"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border-subtle p-4 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-main"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
          </Link>
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 border-b border-border-subtle bg-bg-secondary px-4 py-3 space-y-2">
          <div className="flex items-center justify-between">
            <Logo />
            <ThemeToggle />
          </div>
          <nav className="flex overflow-x-auto gap-1">
            {ADMIN_LINKS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium",
                    active ? "bg-accent/15 text-accent" : "text-text-muted"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
