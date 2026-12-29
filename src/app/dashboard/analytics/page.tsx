import Link from "next/link";
import { BarChart3, Bookmark, Eye, Heart, MessageSquare } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getUserProjects } from "@/lib/queries/projects";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";
import { formatCompactNumber } from "@/lib/utils";

export const metadata = {
  title: "Project Analytics",
};

export default async function AnalyticsPage() {
  const { userId } = await getCurrentUserAndProfile();
  const projects = userId ? await getUserProjects(userId) : [];

  const totals = projects.reduce(
    (acc, p) => ({
      views: acc.views + (p.views_count || 0),
      likes: acc.likes + (p.likes_count || 0),
      bookmarks: acc.bookmarks + (p.bookmarks_count || 0),
      comments: acc.comments + (p.comments_count || 0),
    }),
    { views: 0, likes: 0, bookmarks: 0, comments: 0 }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Project Analytics</h1>
        <p className="mt-1 text-sm text-text-muted">
          Privacy-friendly aggregate metrics across all of your projects. Individual visitor details are never exposed.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Views", value: totals.views, icon: Eye },
          { label: "Total Likes", value: totals.likes, icon: Heart },
          { label: "Total Bookmarks", value: totals.bookmarks, icon: Bookmark },
          { label: "Total Comments", value: totals.comments, icon: MessageSquare },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border-main bg-bg-card p-5"
          >
            <div className="flex items-center justify-between text-text-muted">
              <span className="text-xs font-medium">{item.label}</span>
              <item.icon className="h-4 w-4 text-accent-sky" />
            </div>
            <p className="mt-2 text-3xl font-bold text-text-main tabular-nums">
              {formatCompactNumber(item.value)}
            </p>
          </div>
        ))}
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="Publish a project to start tracking aggregate views, likes, bookmarks, and comments."
          action={
            <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
              Create Project
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-border-main bg-bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-bg-secondary/60 text-xs text-text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium text-right">Views</th>
                  <th className="px-5 py-3 font-medium text-right">Likes</th>
                  <th className="px-5 py-3 font-medium text-right">Bookmarks</th>
                  <th className="px-5 py-3 font-medium text-right">Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-hover/40">
                    <td className="px-5 py-3.5 font-medium text-text-main">
                      <Link href={`/projects/${p.slug}`} className="hover:text-accent">
                        {p.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-text-muted">
                      {p.views_count || 0}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-text-muted">
                      {p.likes_count || 0}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-text-muted">
                      {p.bookmarks_count || 0}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-text-muted">
                      {p.comments_count || 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
