import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { signOutAction } from "@/lib/actions/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId, profile, unreadNotifications, supabaseConfigured } =
    await getCurrentUserAndProfile();

  if (supabaseConfigured && !userId) {
    redirect("/login?next=/dashboard");
  }

  if (supabaseConfigured && profile?.is_suspended) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-main p-4">
        <EmptyState
          icon={ShieldAlert}
          title="Account suspended"
          description="Your account has been suspended and cannot access the dashboard or modify content."
          action={
            <form action={signOutAction}>
              <Button type="submit" variant="secondary" size="sm">
                Log Out
              </Button>
            </form>
          }
        />
      </div>
    );
  }

  return (
    <DashboardShell profile={profile} unreadCount={unreadNotifications}>
      {!supabaseConfigured && (
        <div className="mb-6 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <strong>Supabase is not connected yet.</strong> Add{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (or{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) to{" "}
          <code className="font-mono">.env.local</code> and run the migrations in{" "}
          <code className="font-mono">supabase/migrations/</code> to unlock live projects, profiles, and storage.
        </div>
      )}
      {children}
    </DashboardShell>
  );
}
