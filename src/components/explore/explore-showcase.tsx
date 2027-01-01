"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Heart,
  Layers,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { ProjectCard } from "@/components/projects/project-card";
import { TypedHeroHeadline } from "@/components/explore/typed-hero-headline";
import { useAuthSession } from "@/components/auth/auth-session-listener";
import { Button, buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/feedback";
import { PROJECT_STATUSES, PROJECT_TYPES } from "@/lib/constants";
import { trackProjectSearch } from "@/lib/analytics/ga4";
import { cn, formatCompactNumber } from "@/lib/utils";
import type { Category, Project, Technology } from "@/lib/types";
import type { PreviewProject } from "@/lib/showcase-previews";

interface ExploreShowcaseProps {
  basePath: "/" | "/explore";
  categories: Category[];
  technologies: Technology[];
  projects: Project[];
  total: number;
  page: number;
  totalPages: number;
  isAuthenticated: boolean;
  isPreviewMode: boolean;
}

export function ExploreShowcase({
  basePath,
  categories,
  technologies,
  projects,
  total,
  page,
  totalPages,
  isAuthenticated,
  isPreviewMode,
}: ExploreShowcaseProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isInitialized } = useAuthSession();
  const effectiveAuthenticated = isInitialized ? Boolean(user) : isAuthenticated;
  const [, startTransition] = React.useTransition();
  const [showFilters, setShowFilters] = React.useState(false);
  const [selectedPreview, setSelectedPreview] = React.useState<PreviewProject | null>(null);
  const activeQuery = searchParams.get("q") || "";

  React.useEffect(() => {
    if (!selectedPreview) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedPreview(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedPreview]);

  const activeCategory = searchParams.get("category") || "";
  const activeType = searchParams.get("type") || "";
  const activeTech = searchParams.get("tech") || "";
  const activeStatus = searchParams.get("status") || "";
  const activeTeam = searchParams.get("team") || "all";
  const activeSort = searchParams.get("sort") || "latest";

  const hasFilters = Boolean(
    searchParams.get("q") ||
      activeCategory ||
      activeType ||
      activeTech ||
      activeStatus ||
      (activeTeam && activeTeam !== "all")
  );

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    if (value || key === "q") {
      trackProjectSearch({
        searchTerm: params.get("q") || undefined,
        category: params.get("category") || undefined,
        projectType: params.get("type") || undefined,
        tech: params.get("tech") || undefined,
        status: params.get("status") || undefined,
        team: params.get("team") || undefined,
        sort: params.get("sort") || undefined,
      });
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `${basePath}?${qs}` : basePath);
    });
  }

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const val = String(formData.get("q") || "").trim();
    updateParam("q", val);
  }

  function clearAll() {
    startTransition(() => {
      router.push(basePath);
    });
  }

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPage));
    return `${basePath}?${params.toString()}`;
  }

  const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, idx) => {
    if (totalPages <= 5) return idx + 1;
    if (page <= 3) return idx + 1;
    if (page >= totalPages - 2) return totalPages - 4 + idx;
    return page - 2 + idx;
  });

  const orderedCategories = React.useMemo(() => {
    const list = [...categories];
    const webIdx = list.findIndex(
      (c) => c.slug === "web-development" || c.name.toLowerCase().includes("web development")
    );
    const appIdx = list.findIndex(
      (c) => c.slug === "app-development" || c.name.toLowerCase().includes("app development")
    );
    if (webIdx > -1 && appIdx > -1 && webIdx > appIdx) {
      const [webCat] = list.splice(webIdx, 1);
      list.splice(appIdx, 0, webCat);
    }
    return list;
  }, [categories]);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-3.5 pb-14 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8">
      {/* Centered Hero Header + Unified Search Bar */}
      <section className="mx-auto max-w-4xl text-center">
        <TypedHeroHeadline />
        <p className="mx-auto mt-3.5 sm:mt-4 max-w-[780px] text-pretty text-[14.5px] leading-[1.6] text-text-main/80 dark:text-[#eef3fa] dark:[text-shadow:0_1px_14px_rgba(4,10,24,0.9)] sm:text-[16px] sm:leading-[1.65]">
          Discover inspiring projects across technology, AI, software, hardware, and research.
          <br className="hidden md:inline" />{" "}
          Connect with enthusiasts, showcase your work, collaborate on ideas, and give every contributor the recognition they deserve.
        </p>

        {/* Primary & Secondary Hero CTAs (Homepage) */}
        {basePath === "/" && (
          <div className="mx-auto mt-6 flex max-w-md flex-col items-stretch justify-center gap-3 sm:mt-7 sm:max-w-none sm:flex-row sm:items-center">
            <Link
              href={
                effectiveAuthenticated
                  ? "/dashboard/projects/new"
                  : "/signup?next=%2Fdashboard%2Fprojects%2Fnew"
              }
              className="group inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-accent px-5 text-sm font-semibold text-accent-fg shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-main sm:w-auto"
            >
              <span>Add Your Project</span>
              <ArrowUpRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-main bg-bg-card/85 px-5 text-sm font-medium text-text-main backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/45 hover:bg-surface-hover active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-main sm:w-auto"
            >
              Explore Projects
            </Link>
          </div>
        )}

        {/* Centered Unified Search + Filters Control */}
        <form
          onSubmit={handleSearch}
          className={cn(
            "mx-auto flex max-w-2xl items-center gap-1.5 sm:gap-2 rounded-xl border border-border-main bg-bg-card p-1.5 transition-colors focus-within:border-accent/60",
            basePath === "/" ? "mt-5 sm:mt-6" : "mt-6 sm:mt-8"
          )}
        >
          <div className="relative flex min-w-0 flex-1 items-center">
            <Search className="pointer-events-none absolute left-2.5 sm:left-3 h-4 w-4 text-text-subtle dark:text-[#cbd5e1]" />
            <input
              key={activeQuery}
              name="q"
              type="search"
              aria-label="Search projects"
              defaultValue={activeQuery}
              placeholder="Search projects by title, stack, or engineering domain..."
              className="h-9 sm:h-10 w-full min-w-0 bg-transparent pl-8 sm:pl-9 pr-1.5 text-[13px] sm:text-sm text-text-main placeholder:text-text-subtle dark:placeholder:text-[#cbd5e1]/80 focus:outline-none sm:pr-3"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={cn(
              "inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 sm:px-3.5 text-xs font-medium transition-colors cursor-pointer",
              showFilters || activeType || activeTech || activeStatus || activeTeam !== "all"
                ? "border-accent/50 bg-accent/15 text-accent"
                : "border-border-subtle bg-bg-elevated text-text-muted hover:text-text-main dark:text-[#eef3fa]"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
          <Button type="submit" size="md" className="hidden h-10 px-5 sm:inline-flex">
            Search
          </Button>
        </form>

        {/* Expandable Filter Tray */}
        {showFilters && (
          <div className="mx-auto mt-3 grid max-w-5xl grid-cols-1 gap-2.5 rounded-xl border border-border-subtle bg-bg-card p-3.5 text-left sm:grid-cols-2 lg:grid-cols-5">
            <Select
              aria-label="Filter by project type"
              value={activeType}
              onChange={(e) => updateParam("type", e.target.value)}
            >
              <option value="">All Types</option>
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by technology"
              value={activeTech}
              onChange={(e) => updateParam("tech", e.target.value)}
              disabled={technologies.length === 0 && !isPreviewMode}
            >
              <option value="">All Tech</option>
              {technologies.map((tech) => (
                <option key={tech.id} value={tech.slug}>
                  {tech.name}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by status"
              value={activeStatus}
              onChange={(e) => updateParam("status", e.target.value)}
            >
              <option value="">All Statuses</option>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filter by team mode"
              value={activeTeam}
              onChange={(e) => updateParam("team", e.target.value === "all" ? "" : e.target.value)}
            >
              <option value="all">Team &amp; Solo</option>
              <option value="team">Team Projects</option>
              <option value="solo">Individual Projects</option>
            </Select>

            <Select
              aria-label="Sort projects"
              value={activeSort}
              onChange={(e) => updateParam("sort", e.target.value)}
            >
              <option value="latest">Latest</option>
              <option value="updated">Recently Updated</option>
              <option value="views">Most Viewed</option>
              <option value="likes">Most Liked</option>
              <option value="bookmarks">Most Bookmarked</option>
            </Select>
          </div>
        )}
      </section>

      {/* Interactive Category Filter Row */}
      <nav
        aria-label="Filter projects by category"
        className="no-scrollbar mt-8 flex items-center gap-1.5 overflow-x-auto pb-1 lg:justify-center"
      >
        <button
          type="button"
          onClick={() => updateParam("category", "")}
          className={cn(
            "shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            !activeCategory
              ? "border-accent/55 bg-accent/15 text-accent"
              : "border-border-subtle bg-bg-card text-text-muted hover:border-border-main hover:text-text-main dark:text-[#e2e8f0]"
          )}
        >
          All Projects
        </button>
        {orderedCategories.map((cat) => {
          const active = activeCategory === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam("category", active ? "" : cat.slug)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                active
                  ? "border-accent/55 bg-accent/15 text-accent"
                  : "border-border-subtle bg-bg-card text-text-muted hover:border-border-main hover:text-text-main dark:text-[#e2e8f0]"
              )}
            >
              {cat.name}
            </button>
          );
        })}
      </nav>

      {/* Result Summary, Leaderboard Link & Clear Action */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted dark:text-[#dbe4f0]">
        <div className="flex items-center gap-3">
          {hasFilters ? (
            <>
              <span className="tabular-nums">
                Showing <strong className="text-text-main">{projects.length}</strong> of{" "}
                <strong className="text-text-main">{total}</strong> projects
              </span>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 font-medium text-accent-sky hover:underline cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Clear filters
              </button>
            </>
          ) : (
            <span className="tabular-nums">
              {total > 0
                ? `${total} published ${total === 1 ? "project" : "projects"}`
                : "Discover top community builds"}
            </span>
          )}
        </div>
        <Link
          href={activeCategory ? `/trending?category=${encodeURIComponent(activeCategory)}` : "/trending"}
          className="inline-flex items-center gap-1.5 font-medium text-accent-sky hover:underline whitespace-nowrap shrink-0"
        >
          <TrendingUp className="h-3.5 w-3.5" />
          <span>Trending Leaderboard</span>
        </Link>
      </div>

      {/* Symmetrical 5-Column Project Grid */}
      <section className="mt-6" aria-label="Project showcase grid">
        {projects.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No matching projects found"
            description="Try a different keyword or category filter, or publish the first student project in this domain."
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearAll}>
                  Reset Filters
                </Button>
              ) : (
                <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
                  Showcase a Project
                </Link>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {projects.map((p) => {
              const isPreview = isPreviewMode && "previewOnly" in p;
              return (
                <ProjectCard
                  key={p.id}
                  project={p}
                  isAuthenticated={isAuthenticated}
                  creatorFallback={
                    isPreview ? (p as PreviewProject).creatorLabel : "Student Builder"
                  }
                  onSelect={
                    isPreview
                      ? (item) => setSelectedPreview(item as PreviewProject)
                      : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Pagination Row */}
      {projects.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {page > 1 ? (
            <Link
              href={buildPageHref(page - 1)}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-bg-card text-text-muted hover:border-border-main hover:text-text-main transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
          ) : (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-bg-card/40 text-text-subtle/50">
              <ChevronLeft className="h-4 w-4" />
            </span>
          )}

          {pageNumbers.map((num) => (
            <Link
              key={num}
              href={buildPageHref(num)}
              aria-current={num === page ? "page" : undefined}
              className={cn(
                "inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2.5 text-xs font-medium tabular-nums transition-colors",
                num === page
                  ? "bg-accent text-accent-fg font-semibold"
                  : "border border-border-subtle bg-bg-card text-text-muted hover:border-border-main hover:text-text-main"
              )}
            >
              {num}
            </Link>
          ))}

          {page < totalPages ? (
            <Link
              href={buildPageHref(page + 1)}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-bg-card text-text-muted hover:border-border-main hover:text-text-main transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-bg-card/40 text-text-subtle/50">
              <ChevronRight className="h-4 w-4" />
            </span>
          )}

          <span className="ml-2 text-xs tabular-nums text-text-subtle">
            Page {page} of {totalPages}
          </span>
        </div>
      )}

      {/* Subtle Preview Notice when Supabase is not yet connected */}
      {isPreviewMode && (
        <p className="mt-6 text-center text-xs text-text-subtle">
          Displaying preview showcase projects. Connect Supabase credentials in{" "}
          <code className="font-mono text-text-muted">.env.local</code> to publish and browse live student submissions.
        </p>
      )}

      {/* Fullscreen Lightbox Modal for Preview Items */}
      {selectedPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPreview(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border-main bg-bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPreview(null)}
              aria-label="Close preview"
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-main bg-bg-main/85 text-text-main hover:bg-bg-elevated cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-[16/9] w-full overflow-hidden bg-bg-secondary">
              {selectedPreview.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedPreview.cover_image_url}
                  alt={selectedPreview.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Layers className="h-8 w-8 text-text-subtle" />
                </div>
              )}
            </div>

            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                    <span className="text-accent-sky">{selectedPreview.category?.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedPreview.project_type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedPreview.status}</span>
                  </div>
                  <h2 id="preview-modal-title" className="text-2xl font-bold text-text-main">
                    {selectedPreview.title}
                  </h2>
                </div>
                <div className="flex items-center gap-4 text-xs tabular-nums text-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {formatCompactNumber(selectedPreview.views_count || 0)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-4 w-4" />
                    {formatCompactNumber(selectedPreview.likes_count || 0)}
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-text-muted">
                {selectedPreview.description}
              </p>

              {(selectedPreview.problem_statement || selectedPreview.solution) && (
                <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 sm:grid-cols-2">
                  {selectedPreview.problem_statement && (
                    <div>
                      <h3 className="text-xs font-semibold text-text-main">Problem</h3>
                      <p className="mt-1 text-xs leading-relaxed text-text-muted">
                        {selectedPreview.problem_statement}
                      </p>
                    </div>
                  )}
                  {selectedPreview.solution && (
                    <div>
                      <h3 className="text-xs font-semibold text-text-main">Approach</h3>
                      <p className="mt-1 text-xs leading-relaxed text-text-muted">
                        {selectedPreview.solution}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {selectedPreview.technologies && selectedPreview.technologies.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4 text-xs text-text-muted">
                  <span className="font-medium text-text-main">Stack:</span>
                  {selectedPreview.technologies.map((tech, idx) => (
                    <React.Fragment key={tech.id}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span className="font-mono">{tech.name}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
                <span className="text-xs text-text-subtle">
                  Preview item by {selectedPreview.creatorLabel}
                </span>
                <Link
                  href="/signup"
                  onClick={() => setSelectedPreview(null)}
                  className={buttonClasses("primary", "sm")}
                >
                  Publish Your Own Project
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
