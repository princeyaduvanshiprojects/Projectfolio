import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { AdminShell } from "@/components/layout/admin-shell";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId, profile, supabaseConfigured } = await getCurrentUserAndProfile();

  if (supabaseConfigured && !userId) {
    redirect("/login?next=/admin");
  }

  if (supabaseConfigured && (profile?.role !== "admin" || profile?.is_suspended)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-main p-4">
        <EmptyState
          icon={ShieldAlert}
          title="Administrator access required"
          description="Your account does not have permission to access the moderation console."
          action={
            <Link href="/dashboard" className={buttonClasses("primary", "sm")}>
              Return to Dashboard
            </Link>
          }
        />
      </div>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
