import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { NavbarClient } from "./navbar-client";
import Link from "next/link";
import { Database } from "lucide-react";

export async function Navbar() {
  const { userId, profile, unreadNotifications, supabaseConfigured } =
    await getCurrentUserAndProfile();

  return (
    <>
      {!supabaseConfigured && (
        <div className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-xs text-warning">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-1.5 gap-y-1 font-medium leading-relaxed">
            <Database className="h-3.5 w-3.5 shrink-0" />
            <span>Supabase environment variables are not connected yet. Add</span>
            <code className="break-all rounded bg-bg-card/80 px-1.5 py-0.5 font-mono text-[11px] text-text-main">
              NEXT_PUBLIC_SUPABASE_URL
            </code>
            <span>and</span>
            <code className="break-all rounded bg-bg-card/80 px-1.5 py-0.5 font-mono text-[11px] text-text-main">
              NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            </code>
            <span>(or</span>
            <code className="break-all rounded bg-bg-card/80 px-1.5 py-0.5 font-mono text-[11px] text-text-main">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>
            <span>) to enable live Auth, PostgreSQL &amp; Storage.</span>
            <Link href="/how-it-works" className="underline hover:opacity-80 whitespace-nowrap">
              See setup
            </Link>
          </div>
        </div>
      )}
      <NavbarClient
        isAuthenticated={Boolean(userId)}
        profile={profile}
        unreadNotifications={unreadNotifications}
      />
    </>
  );
}
