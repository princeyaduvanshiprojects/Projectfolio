import Link from "next/link";
import { Bookmark } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getUserBookmarkedProjects } from "@/lib/queries/projects";
import { ProjectCard } from "@/components/projects/project-card";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";

export const metadata = {
  title: "Saved Projects",
};

export default async function BookmarksPage() {
  const { userId } = await getCurrentUserAndProfile();
  const projects = userId ? await getUserBookmarkedProjects(userId) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Saved Projects</h1>
        <p className="mt-1 text-sm text-text-muted">
          Your bookmarks are strictly private — only you can see the projects you save.
        </p>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved projects yet"
          description="Bookmark interesting student projects from Explore to revisit them later."
          action={
            <Link href="/explore" className={buttonClasses("primary", "sm")}>
              Explore Projects
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={{ ...p, user_has_bookmarked: true }}
              isAuthenticated
            />
          ))}
        </div>
      )}
    </div>
  );
}
