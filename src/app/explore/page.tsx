import Link from "next/link";
import { Compass, Plus } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ProjectCard } from "@/components/projects/project-card";
import { ExploreControls } from "@/components/explore/explore-controls";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories, getTechnologies, searchProjects } from "@/lib/queries/projects";
import * as React from "react";

export const metadata = {
  title: "Explore Student Projects",
  description:
    "Discover engineering and technology student projects by category, tech stack, type, and status.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Number(sp.page || "1") || 1;

  const [{ userId }, categories, technologies, results] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
    getTechnologies(),
    searchProjects({
      q: sp.q,
      category: sp.category,
      type: sp.type,
      tech: sp.tech,
      status: sp.status,
      teamMode: sp.team === "team" || sp.team === "solo" ? sp.team : "all",
      sort:
        sp.sort === "updated" ||
        sp.sort === "views" ||
        sp.sort === "likes" ||
        sp.sort === "bookmarks"
          ? sp.sort
          : "latest",
      page,
    }),
  ]);

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => {
      if (v && k !== "page") params.set(k, v);
    });
    params.set("page", String(nextPage));
    return `/explore?${params.toString()}`;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-text-main">
              Explore Projects
            </h1>
            <p className="mt-1.5 text-sm text-text-muted">
              Discover academic builds, hackathon prototypes, research work, and open-source tools built by students.
            </p>
          </div>
          <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
            <Plus className="h-4 w-4" />
            Showcase Your Project
          </Link>
        </div>

        {/* Discovery Collections pills */}
        <div className="flex overflow-x-auto gap-2 pb-1">
          {[
            { label: "All Projects", href: "/explore" },
            { label: "Hackathon", href: "/explore?type=Hackathon+Project" },
            { label: "Research", href: "/explore?type=Research+Project" },
            { label: "Open Source", href: "/explore?status=Open+Source" },
            { label: "AI & ML", href: "/explore?category=ai-machine-learning" },
            { label: "Web Dev", href: "/explore?category=web-development" },
            { label: "IoT & Robotics", href: "/explore?category=iot-robotics" },
            { label: "Looking for Contributors", href: "/explore?status=Looking+for+Contributors" },
          ].map((col) => (
            <Link
              key={col.label}
              href={col.href}
              className="shrink-0 rounded-lg border border-border-main bg-bg-card px-3 py-1.5 text-xs font-medium text-text-muted hover:border-accent/50 hover:text-text-main transition-colors"
            >
              {col.label}
            </Link>
          ))}
        </div>

        <React.Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-bg-card" />}>
          <ExploreControls categories={categories} technologies={technologies} />
        </React.Suspense>

        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>
            Showing <strong className="text-text-main">{results.projects.length}</strong> of{" "}
            <strong className="text-text-main">{results.total}</strong> projects
          </span>
        </div>

        {results.projects.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No matching projects found"
            description="Try adjusting your search or filters — or be the first student to publish a project in this category once Supabase is connected."
            action={
              <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
                Showcase a Project
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {results.projects.map((p) => (
                <ProjectCard key={p.id} project={p} isAuthenticated={Boolean(userId)} />
              ))}
            </div>

            {results.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                {results.page > 1 && (
                  <Link
                    href={buildPageHref(results.page - 1)}
                    className={buttonClasses("secondary", "sm")}
                  >
                    Previous
                  </Link>
                )}
                <span className="px-3 text-sm text-text-muted">
                  Page {results.page} of {results.totalPages}
                </span>
                {results.page < results.totalPages && (
                  <Link
                    href={buildPageHref(results.page + 1)}
                    className={buttonClasses("secondary", "sm")}
                  >
                    Next
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
