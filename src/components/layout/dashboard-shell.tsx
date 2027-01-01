"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Bookmark,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/lib/actions/auth";
import { useAuthSession } from "@/components/auth/auth-session-listener";
import { trackLogout } from "@/lib/analytics/ga4";
import type { Profile } from "@/lib/types";

interface DashboardShellProps {
  profile: Profile | null;
  unreadCount: number;
  children: React.ReactNode;
}

const SIDEBAR_LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/projects", label: "My Projects", icon: FolderGit2 },
  { href: "/dashboard/contributions", label: "Contributions", icon: Users },
  { href: "/dashboard/bookmarks", label: "Saved Projects", icon: Bookmark },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({
  profile,
  unreadCount,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const { clearSessionState } = useAuthSession();
  const [loggingOut, setLoggingOut] = React.useState(false);
  const loggingOutRef = React.useRef(false);

  function handleLogoutSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (loggingOutRef.current) {
      e.preventDefault();
      return;
    }
    loggingOutRef.current = true;
    setLoggingOut(true);
    trackLogout();
    clearSessionState();
  }

  return (
    <div className="min-h-screen flex bg-bg-main">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-border-subtle bg-bg-secondary sticky top-0 h-screen">
        <div className="flex h-16 items-center justify-between px-4 border-b border-border-subtle">
          <Logo />
        </div>

        <div className="p-4">
          <Link
            href="/dashboard/projects/new"
            className={buttonClasses("primary", "md", "w-full")}
          >
            <Plus className="h-4 w-4" />
            New Project
          </Link>
        </div>

        <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-3 space-y-1">
          {SIDEBAR_LINKS.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent/15 text-accent"
                    : "text-text-muted hover:bg-surface-hover hover:text-text-main"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.href === "/dashboard/notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-fg">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="my-3 border-t border-border-subtle pt-3 space-y-1">
            <Link
              href="/explore"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-text-muted hover:bg-surface-hover hover:text-text-main"
            >
              <Compass className="h-4 w-4" />
              Explore Platform
            </Link>
            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-accent/10"
              >
                <Shield className="h-4 w-4" />
                Admin Console
              </Link>
            )}
          </div>
        </nav>

        <div className="border-t border-border-subtle p-4 space-y-3">
          {profile && (
            <Link
              href={`/u/${profile.username}`}
              className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-surface-hover transition-colors"
            >
              <Avatar src={profile.avatar_url} name={profile.full_name} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-text-main">
                  {profile.full_name}
                </p>
                <p className="truncate text-xs text-text-muted">@{profile.username}</p>
              </div>
            </Link>
          )}
          <div className="flex items-center justify-between gap-2">
            <ThemeToggle />
            <form action={signOutAction} onSubmit={handleLogoutSubmit} className="flex-1">
              <button
                type="submit"
                aria-disabled={loggingOut}
                className={buttonClasses(
                  "outline",
                  "sm",
                  cn("w-full text-text-muted", loggingOut && "pointer-events-none opacity-50")
                )}
              >
                <LogOut className="h-3.5 w-3.5" />
                {loggingOut ? "Logging out..." : "Log Out"}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-border-subtle bg-bg-secondary/95 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
                <Plus className="h-4 w-4" />
                New
              </Link>
            </div>
          </div>
          <nav className="flex overflow-x-auto gap-1 px-3 pb-2">
            {SIDEBAR_LINKS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium",
                    active
                      ? "bg-accent/15 text-accent"
                      : "text-text-muted hover:bg-surface-hover"
                  )}
                >
                  <item.icon className="h-3.5 w-3.5" />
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
