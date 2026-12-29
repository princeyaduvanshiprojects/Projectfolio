import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";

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

  return (
    <DashboardShell profile={profile} unreadCount={unreadNotifications}>
      {!supabaseConfigured && (
        <div className="mb-6 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <strong>Supabase is not connected yet.</strong> Add{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
          <code className="font-mono">.env.local</code> and run the migrations in{" "}
          <code className="font-mono">supabase/migrations/</code> to unlock live projects, profiles, and storage.
        </div>
      )}
      {children}
    </DashboardShell>
  );
}
