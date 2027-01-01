import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Eye,
  FolderGit2,
  Heart,
  Plus,
  Users,
} from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getUserProjects } from "@/lib/queries/projects";
import { createClient } from "@/lib/supabase/server";
import { buttonClasses } from "@/components/ui/button";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { formatCompactNumber, formatDate } from "@/lib/utils";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const { userId, email, profile, supabaseConfigured } = await getCurrentUserAndProfile();

  const projects = userId ? await getUserProjects(userId) : [];
  let acceptedContribs = 0;
  let pendingInvites = 0;
  let bookmarksCount = 0;

  if (supabaseConfigured && userId) {
    const supabase = await createClient();
    const normalizedEmail = email?.trim().toLowerCase() || null;
    const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
    const admin = normalizedEmail ? createAdminClientIfConfigured() : null;
    const emailReader = admin || supabase;

    const [aRes, pUserRes, pEmailRes, bRes] = await Promise.all([
      supabase
        .from("project_contributors")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("invitation_status", "accepted"),
      supabase
        .from("project_contributors")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("invitation_status", "pending"),
      normalizedEmail
        ? emailReader
            .from("project_contributors")
            .select("id", { count: "exact", head: true })
            .is("user_id", null)
            .ilike("invited_email", normalizedEmail)
            .eq("invitation_status", "pending")
        : Promise.resolve({ count: 0 }),
      supabase
        .from("bookmarks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
    ]);
    acceptedContribs = aRes.count ?? 0;
    pendingInvites = (pUserRes.count ?? 0) + (pEmailRes.count ?? 0);
    bookmarksCount = bRes.count ?? 0;
  }

  const totalViews = projects.reduce((s, p) => s + (p.views_count || 0), 0);
  const totalLikes = projects.reduce((s, p) => s + (p.likes_count || 0), 0);

  const profileChecks = [
    Boolean(profile?.full_name),
    Boolean(profile?.headline),
    Boolean(profile?.bio),
    Boolean(profile?.education),
    Boolean(profile?.institution),
    Boolean(profile?.skills && profile.skills.length > 0),
    Boolean(profile?.avatar_url),
  ];
  const completionPct = Math.round(
    (profileChecks.filter(Boolean).length / profileChecks.length) * 100
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Welcome back{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your projects, contributor invitations, and community engagement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {profile && (
            <Link
              href={`/u/${profile.username}`}
              className={buttonClasses("outline", "sm")}
            >
              View Public Profile
            </Link>
          )}
          <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
            <Plus className="h-4 w-4" />
            Showcase Project
          </Link>
        </div>
      </div>

      {/* Profile completion nudge */}
      {completionPct < 100 && (
        <div className="flex flex-col gap-4 rounded-xl border border-border-main bg-bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between max-w-md">
              <span className="text-sm font-medium text-text-main">Profile completion</span>
              <span className="font-mono text-xs text-accent-sky">{completionPct}%</span>
            </div>
            <div className="h-2 max-w-md overflow-hidden rounded-full bg-bg-secondary">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
          <Link href="/dashboard/settings" className={buttonClasses("secondary", "sm")}>
            Complete Profile
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: "My Projects", value: projects.length, icon: FolderGit2 },
          { label: "Contributions", value: acceptedContribs, icon: Users },
          { label: "Saved Projects", value: bookmarksCount, icon: Bookmark },
          { label: "Total Views", value: formatCompactNumber(totalViews), icon: Eye },
          { label: "Total Likes", value: formatCompactNumber(totalLikes), icon: Heart },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border-main bg-bg-card p-4"
          >
            <div className="flex items-center justify-between text-text-muted">
              <span className="text-xs font-medium">{stat.label}</span>
              <stat.icon className="h-4 w-4 text-text-subtle" />
            </div>
            <p className="mt-2 text-2xl font-bold text-text-main tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Pending Invitations */}
      {pendingInvites > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-accent-sky/30 bg-accent-sky/10 p-4">
          <p className="text-sm text-text-main">
            You have <strong>{pendingInvites}</strong> pending contributor invitation
            {pendingInvites > 1 ? "s" : ""} waiting for your response.
          </p>
          <Link href="/dashboard/contributions" className={buttonClasses("primary", "sm")}>
            Review Invites
          </Link>
        </div>
      )}

      {/* Recent Projects Table */}
      <section className="rounded-xl border border-border-main bg-bg-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2 className="text-base font-semibold text-text-main">Recent Projects</h2>
          <Link
            href="/dashboard/projects"
            className="text-xs font-medium text-accent hover:underline"
          >
            View all
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-text-muted">
              You haven&apos;t created any projects yet. GitHub URL is never required.
            </p>
            <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
              <Plus className="h-4 w-4" />
              Create Your First Project
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-bg-secondary/60 text-xs text-text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Visibility</th>
                  <th className="px-5 py-3 font-medium">Updated</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {projects.slice(0, 5).map((p) => (
                  <tr key={p.id} className="hover:bg-surface-hover/40">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/projects/${p.slug}`}
                        className="font-medium text-text-main hover:text-accent"
                      >
                        {p.title}
                      </Link>
                      {p.is_draft && (
                        <Badge variant="warning" className="ml-2">
                          Draft
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 capitalize text-text-muted">
                      {p.visibility}
                    </td>
                    <td className="px-5 py-3.5 text-text-muted">
                      {formatDate(p.updated_at)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/dashboard/projects/${p.id}/edit`}
                        className="text-xs font-medium text-accent hover:underline"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
