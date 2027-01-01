"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LayoutDashboard, LogOut, Menu, Plus, Shield, User, X } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/lib/actions/auth";
import { useAuthSession } from "@/components/auth/auth-session-listener";
import { trackLogout } from "@/lib/analytics/ga4";
import type { Profile } from "@/lib/types";

const NAV_LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/trending", label: "Leaderboard" },
  { href: "/categories", label: "Categories" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
];

interface NavbarClientProps {
  isAuthenticated: boolean;
  profile: Profile | null;
  unreadNotifications: number;
}

export function NavbarClient({
  isAuthenticated,
  profile,
  unreadNotifications,
}: NavbarClientProps) {
  const pathname = usePathname();
  const { user, isInitialized, clearSessionState } = useAuthSession();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const loggingOutRef = React.useRef(false);

  const effectiveIsAuthenticated =
    !loggingOut && (isAuthenticated || (isInitialized && Boolean(user)));

  function handleLogoutSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (loggingOutRef.current) {
      e.preventDefault();
      return;
    }
    loggingOutRef.current = true;
    setLoggingOut(true);
    setMenuOpen(false);
    setMobileOpen(false);
    trackLogout();
    clearSessionState();
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-bg-main/90 backdrop-blur-md">
      <div className="mx-auto flex h-[58px] sm:h-16 max-w-[1400px] items-center justify-between gap-2 sm:gap-6 px-2.5 min-[360px]:px-3 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/explore"
                ? pathname === "/" || pathname === "/explore" || pathname.startsWith("/explore/")
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "whitespace-nowrap shrink-0 text-sm font-medium transition-colors",
                  active
                    ? "text-text-main underline decoration-accent decoration-2 underline-offset-8"
                    : "text-text-muted hover:text-text-main"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-2.5">
          <ThemeToggle />

          {effectiveIsAuthenticated ? (
            <>
              <Link
                href="/dashboard/projects/new"
                className={cn(buttonClasses("primary", "sm"), "hidden sm:inline-flex whitespace-nowrap shrink-0")}
              >
                <Plus className="h-4 w-4" />
                <span>Showcase Project</span>
              </Link>

              <Link
                href="/dashboard/notifications"
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-secondary text-text-muted hover:bg-surface-hover hover:text-text-main transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-fg">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>

              {profile ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-expanded={menuOpen}
                    aria-label="Open account menu"
                    title={profile.full_name || "Account"}
                    className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-border-main bg-bg-secondary p-0.5 hover:border-accent/60 hover:ring-2 hover:ring-accent/25 transition-all cursor-pointer"
                  >
                    <Avatar
                      src={profile.avatar_url}
                      name={profile.full_name}
                      size="sm"
                      className="h-full w-full border-0"
                    />
                  </button>

                  {menuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setMenuOpen(false)}
                        aria-hidden="true"
                      />
                      <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-border-main bg-bg-card p-1.5 shadow-xl">
                        <div className="px-3 py-2 border-b border-border-subtle mb-1">
                          <p className="text-sm font-semibold text-text-main truncate">
                            {profile.full_name}
                          </p>
                          <p className="text-xs text-text-muted truncate">
                            @{profile.username}
                          </p>
                        </div>
                        <Link
                          href={`/u/${profile.username}`}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-main hover:bg-surface-hover"
                        >
                          <User className="h-4 w-4 text-text-muted" />
                          Public Profile
                        </Link>
                        <Link
                          href="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-main hover:bg-surface-hover"
                        >
                          <LayoutDashboard className="h-4 w-4 text-text-muted" />
                          Dashboard
                        </Link>
                        {profile.role === "admin" && (
                          <Link
                            href="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-accent hover:bg-accent/10"
                          >
                            <Shield className="h-4 w-4" />
                            Admin Console
                          </Link>
                        )}
                        <form
                          action={signOutAction}
                          onSubmit={handleLogoutSubmit}
                          className="mt-1 border-t border-border-subtle pt-1"
                        >
                          <button
                            type="submit"
                            aria-disabled={loggingOut}
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-error hover:bg-error/10 cursor-pointer",
                              loggingOut && "pointer-events-none opacity-50"
                            )}
                          >
                            <LogOut className="h-4 w-4" />
                            {loggingOut ? "Logging out..." : "Log Out"}
                          </button>
                        </form>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <Link
                    href="/dashboard"
                    aria-label="Dashboard"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-main bg-bg-secondary text-text-main md:hidden"
                  >
                    <Avatar
                      src={null}
                      name={user?.email || "Account"}
                      size="sm"
                      className="h-full w-full border-0"
                    />
                  </Link>
                  <form
                    action={signOutAction}
                    onSubmit={handleLogoutSubmit}
                    className="hidden md:block"
                  >
                    <button
                      type="submit"
                      aria-disabled={loggingOut}
                      className={cn(
                        buttonClasses("ghost", "sm"),
                        "text-error whitespace-nowrap shrink-0",
                        loggingOut && "pointer-events-none opacity-50"
                      )}
                    >
                      <LogOut className="h-4 w-4" />
                      {loggingOut ? "Logging out..." : "Log Out"}
                    </button>
                  </form>
                </>
              )}
            </>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <Link
                href="/login"
                className="whitespace-nowrap shrink-0 text-sm font-medium text-text-muted hover:text-text-main transition-colors"
              >
                Log In
              </Link>
              <Link href="/signup" className={buttonClasses("primary", "sm", "h-9 px-4 whitespace-nowrap shrink-0")}>
                Get Started Free
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border-main bg-bg-secondary text-text-main md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border-subtle bg-bg-secondary px-4 py-4 md:hidden space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "block rounded-lg px-3 py-2.5 text-sm font-medium",
                pathname === link.href
                  ? "bg-bg-elevated text-text-main"
                  : "text-text-muted hover:bg-surface-hover hover:text-text-main"
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 border-t border-border-subtle pt-3 flex flex-col gap-2">
            {effectiveIsAuthenticated ? (
              <>
                <Link
                  href="/dashboard/projects/new"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses("primary", "md", "w-full justify-start sm:hidden")}
                >
                  <Plus className="h-4 w-4" />
                  Showcase Project
                </Link>
                {profile && (
                  <Link
                    href={`/u/${profile.username}`}
                    onClick={() => setMobileOpen(false)}
                    className={buttonClasses("secondary", "md", "w-full justify-start")}
                  >
                    <User className="h-4 w-4" />
                    Public Profile
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses("outline", "md", "w-full justify-start")}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                {profile?.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className={buttonClasses("outline", "md", "w-full justify-start")}
                  >
                    <Shield className="h-4 w-4" />
                    Admin Console
                  </Link>
                )}
                <form action={signOutAction} onSubmit={handleLogoutSubmit}>
                  <button
                    type="submit"
                    aria-disabled={loggingOut}
                    className={buttonClasses(
                      "ghost",
                      "md",
                      cn("w-full justify-start text-error", loggingOut && "pointer-events-none opacity-50")
                    )}
                  >
                    <LogOut className="h-4 w-4" />
                    {loggingOut ? "Logging out..." : "Log Out"}
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses("secondary", "md", "w-full")}
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses("primary", "md", "w-full")}
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
