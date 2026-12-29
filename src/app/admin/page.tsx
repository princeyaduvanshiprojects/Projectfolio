import { Flag, FolderGit2, ShieldCheck, Sparkles, UserX, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { formatDate } from "@/lib/utils";

export const metadata = {
  title: "Admin Overview",
};

export default async function AdminOverviewPage() {
  let stats = {
    users: 0,
    projects: 0,
    published: 0,
    pendingReports: 0,
    suspended: 0,
    featured: 0,
  };
  let auditLogs: Array<{
    id: string;
    action: string;
    target_type: string;
    created_at: string;
    admin?: { username?: string } | null;
  }> = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [u, p, pub, rep, sus, feat, logs] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("projects").select("id", { count: "exact", head: true }),
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("is_draft", false)
        .eq("visibility", "public"),
      supabase
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_suspended", true),
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("is_featured", true),
      supabase
        .from("audit_logs")
        .select("id, action, target_type, created_at, admin:profiles!audit_logs_admin_id_fkey(username)")
        .order("created_at", { ascending: false })
        .limit(12),
    ]);
    stats = {
      users: u.count ?? 0,
      projects: p.count ?? 0,
      published: pub.count ?? 0,
      pendingReports: rep.count ?? 0,
      suspended: sus.count ?? 0,
      featured: feat.count ?? 0,
    };
    auditLogs = (logs.data || []) as unknown as typeof auditLogs;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Admin Overview</h1>
        <p className="mt-1 text-sm text-text-muted">
          Monitor platform health, moderation queue, featured projects, and audit history.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {[
          { label: "Total Users", value: stats.users, icon: Users },
          { label: "Total Projects", value: stats.projects, icon: FolderGit2 },
          { label: "Published Projects", value: stats.published, icon: ShieldCheck },
          { label: "Pending Reports", value: stats.pendingReports, icon: Flag },
          { label: "Suspended Accounts", value: stats.suspended, icon: UserX },
          { label: "Featured Projects", value: stats.featured, icon: Sparkles },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border-main bg-bg-card p-5"
          >
            <div className="flex items-center justify-between text-text-muted">
              <span className="text-xs font-medium">{item.label}</span>
              <item.icon className="h-4 w-4 text-accent" />
            </div>
            <p className="mt-2 text-2xl font-bold text-text-main tabular-nums">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-border-main bg-bg-card overflow-hidden">
        <div className="border-b border-border-subtle px-5 py-4">
          <h2 className="text-base font-semibold text-text-main">Recent Moderation Audit Log</h2>
        </div>
        {auditLogs.length === 0 ? (
          <p className="p-8 text-center text-sm text-text-muted">
            No administrative actions recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-border-subtle">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <span className="font-mono text-xs text-accent-sky">{log.action}</span>{" "}
                  <span className="text-text-muted">on {log.target_type}</span>{" "}
                  {log.admin?.username && (
                    <span className="text-text-subtle">by @{log.admin.username}</span>
                  )}
                </div>
                <span className="text-xs text-text-subtle">{formatDate(log.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
