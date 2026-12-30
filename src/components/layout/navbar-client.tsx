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
import type { Profile } from "@/lib/types";

const NAV_LINKS = [
  { href: "/explore", label: "Explore" },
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
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-bg-main/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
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

        <div className="flex shrink-0 items-center gap-2.5">
          <ThemeToggle />

          {isAuthenticated ? (
            <>
              <Link
                href="/dashboard"
                className={cn(buttonClasses("outline", "sm"), "hidden sm:inline-flex whitespace-nowrap shrink-0")}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>

              <Link
                href="/dashboard/projects/new"
                className={cn(buttonClasses("primary", "sm"), "hidden lg:inline-flex whitespace-nowrap shrink-0")}
              >
                <Plus className="h-4 w-4" />
                <span>Showcase Project</span>
              </Link>

              <Link
                href="/dashboard/notifications"
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-secondary text-text-muted hover:bg-surface-hover hover:text-text-main transition-colors"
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
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-main bg-bg-secondary p-0.5 hover:border-accent/60 hover:ring-2 hover:ring-accent/25 transition-all cursor-pointer"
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
                          href="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-main hover:bg-surface-hover"
                        >
                          <LayoutDashboard className="h-4 w-4 text-text-muted" />
                          Dashboard
                        </Link>
                        <Link
                          href={`/u/${profile.username}`}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-main hover:bg-surface-hover"
                        >
                          <User className="h-4 w-4 text-text-muted" />
                          Public Profile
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
                        <form action={signOutAction} className="mt-1 border-t border-border-subtle pt-1">
                          <button
                            type="submit"
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-error hover:bg-error/10 cursor-pointer"
                          >
                            <LogOut className="h-4 w-4" />
                            Log Out
                          </button>
                        </form>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <form action={signOutAction} className="hidden md:block">
                  <button
                    type="submit"
                    className={cn(buttonClasses("ghost", "sm"), "text-error whitespace-nowrap shrink-0")}
                  >
                    <LogOut className="h-4 w-4" />
                    Log Out
                  </button>
                </form>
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
                Sign Up
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-main bg-bg-secondary text-text-main md:hidden cursor-pointer"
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
            {isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={buttonClasses("secondary", "md", "w-full justify-start")}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                {profile && (
                  <Link
                    href={`/u/${profile.username}`}
                    onClick={() => setMobileOpen(false)}
                    className={buttonClasses("outline", "md", "w-full justify-start")}
                  >
                    <User className="h-4 w-4" />
                    Public Profile
                  </Link>
                )}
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
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className={buttonClasses("ghost", "md", "w-full justify-start text-error")}
                  >
                    <LogOut className="h-4 w-4" />
                    Log Out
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
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
