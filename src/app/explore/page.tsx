import * as React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ExploreShowcase } from "@/components/explore/explore-showcase";
import { HeroAmbientBackdrop } from "@/components/explore/hero-ambient-backdrop";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories, getTechnologies, searchProjects } from "@/lib/queries/projects";
import { filterPreviewProjects } from "@/lib/showcase-previews";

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
  const sort =
    sp.sort === "updated" ||
    sp.sort === "views" ||
    sp.sort === "likes" ||
    sp.sort === "bookmarks"
      ? sp.sort
      : "latest";

  const [{ userId, supabaseConfigured }, categories, technologies] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
    getTechnologies(),
  ]);

  const liveResults = supabaseConfigured
    ? await searchProjects({
        q: sp.q,
        category: sp.category,
        type: sp.type,
        tech: sp.tech,
        status: sp.status,
        teamMode: sp.team === "team" || sp.team === "solo" ? sp.team : "all",
        sort,
        page,
      })
    : null;

  const usePreview = !supabaseConfigured;
  const previewResults = usePreview
    ? filterPreviewProjects({
        q: sp.q,
        category: sp.category,
        type: sp.type,
        status: sp.status,
        tech: sp.tech,
        sort,
        page,
      })
    : null;

  const data = usePreview ? previewResults! : liveResults!;
  const previewTechnologies = usePreview
    ? Array.from(
        new Map(
          previewResults!.projects
            .flatMap((p) => p.technologies || [])
            .map((t) => [t.slug, t])
        ).values()
      ).sort((a, b) => a.name.localeCompare(b.name))
    : technologies;

  return (
    <div className="min-h-screen flex flex-col bg-bg-main">
      <Navbar />
      <main className="relative flex-1 overflow-x-clip">
        <HeroAmbientBackdrop />
        <div className="relative z-10">
          <React.Suspense
            fallback={<div className="mx-auto max-w-[1400px] px-6 py-24 text-center text-sm text-text-muted">Loading projects...</div>}
          >
            <ExploreShowcase
              basePath="/explore"
              categories={categories}
              technologies={usePreview ? previewTechnologies : technologies}
              projects={data.projects}
              total={data.total}
              page={data.page}
              totalPages={data.totalPages}
              isAuthenticated={Boolean(userId)}
              isPreviewMode={usePreview}
            />
          </React.Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
