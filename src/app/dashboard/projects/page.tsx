import Link from "next/link";
import { FolderGit2, Pencil, Plus } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getUserProjects } from "@/lib/queries/projects";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { formatDate } from "@/lib/utils";
import { ProjectRowActions } from "./project-row-actions";

export const metadata = {
  title: "My Projects",
};

export default async function DashboardProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "published" } = await searchParams;
  const { userId } = await getCurrentUserAndProfile();
  const allProjects = userId ? await getUserProjects(userId) : [];

  const published = allProjects.filter((p) => !p.is_draft && !p.is_archived);
  const drafts = allProjects.filter((p) => p.is_draft);
  const archived = allProjects.filter((p) => p.is_archived && !p.is_draft);

  const activeList =
    tab === "drafts" ? drafts : tab === "archived" ? archived : published;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">My Projects</h1>
          <p className="mt-1 text-sm text-text-muted">
            Create, edit, archive, and manage contributor invitations for your builds.
          </p>
        </div>
        <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
          <Plus className="h-4 w-4" />
          New Project
        </Link>
      </div>

      <div className="flex gap-2 border-b border-border-subtle pb-3">
        {[
          { key: "published", label: `Published (${published.length})` },
          { key: "drafts", label: `Drafts (${drafts.length})` },
          { key: "archived", label: `Archived (${archived.length})` },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/dashboard/projects?tab=${item.key}`}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === item.key
                ? "bg-accent/15 text-accent"
                : "text-text-muted hover:bg-surface-hover hover:text-text-main"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {activeList.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={`No ${tab} projects`}
          description="Start documenting your project — no GitHub repository required."
          action={
            <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
              <Plus className="h-4 w-4" />
              Create Project
            </Link>
          }
        />
      ) : (
        <div className="divide-y divide-border-subtle rounded-xl border border-border-main bg-bg-card">
          {activeList.map((p) => (
            <div
              key={p.id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/projects/${p.slug}`}
                    className="text-base font-semibold text-text-main hover:text-accent"
                  >
                    {p.title}
                  </Link>
                  <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge>
                  <Badge variant="outline" className="capitalize">
                    {p.visibility}
                  </Badge>
                </div>
                <p className="text-sm text-text-muted line-clamp-1">{p.tagline}</p>
                <p className="text-xs text-text-subtle">
                  {p.project_type} · Updated {formatDate(p.updated_at)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/dashboard/projects/${p.id}/edit`}
                  className={buttonClasses("secondary", "sm")}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit &amp; Team
                </Link>
                <ProjectRowActions projectId={p.id} isArchived={p.is_archived} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
