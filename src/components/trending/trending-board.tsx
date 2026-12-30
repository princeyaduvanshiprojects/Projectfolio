"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Award,
  Bookmark,
  Clock,
  Eye,
  Flame,
  Heart,
  Layers,
  MessageSquare,
  Plus,
  Scale,
  ShieldCheck,
  Star,
  TrendingUp,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { toggleBookmarkAction, toggleLikeAction } from "@/lib/actions/projects";
import { cn, formatCompactNumber, formatRelativeTime, sanitizeUrl } from "@/lib/utils";
import type { Category } from "@/lib/types";
import type { RankedProject, TrendingTab } from "@/lib/queries/trending";

interface TrendingBoardProps {
  tab: TrendingTab;
  activeCategory: string | null;
  categories: Category[];
  projects: RankedProject[];
  totalEligible: number;
  windowFallback: boolean;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}

const TAB_CONFIG: Array<{
  id: TrendingTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    id: "today",
    label: "Trending Today",
    shortLabel: "Today",
    description: "Momentum from verified engagement over the last 24 hours, balanced with freshness decay.",
    icon: Flame,
  },
  {
    id: "week",
    label: "Top Projects This Week",
    shortLabel: "This Week",
    description: "Highest sustained community interest and peer reviews across the past 7 days.",
    icon: TrendingUp,
  },
  {
    id: "appreciated",
    label: "Most Appreciated",
    shortLabel: "Most Appreciated",
    description: "All-time quality score combining unique likes, saves, discussions, and Bayesian peer ratings.",
    icon: Award,
  },
  {
    id: "newest",
    label: "Newest Projects",
    shortLabel: "Newest",
    description: "Freshly published student builds in chronological order so every new launch gets seen.",
    icon: Clock,
  },
];

const FAIR_RANKING_RULES = [
  {
    icon: ShieldCheck,
    title: "Deduplicated Signals",
    body: "Likes, saves, and reviews are enforced as unique per authenticated account. Repeated comments from the same user count only once.",
  },
  {
    icon: UserX,
    title: "No Self or Team Votes",
    body: "Likes, reviews, and comments from a project owner or accepted teammates are automatically excluded from leaderboard scoring.",
  },
  {
    icon: Scale,
    title: "Log-Dampened Views",
    body: "Views are deduplicated server-side and weighted logarithmically so raw traffic spikes cannot drown out smaller, high-quality builds.",
  },
  {
    icon: Star,
    title: "Bayesian Quality & Decay",
    body: "Peer ratings use Bayesian smoothing so one 5-star vote cannot outrank steady consensus, while time decay keeps rankings fresh.",
  },
];

function rankAccent(rank: number): string {
  if (rank === 1) return "text-accent";
  if (rank === 2) return "text-accent-sky";
  if (rank === 3) return "text-text-main";
  return "text-text-subtle";
}

function ProjectThumbnail({
  src,
  title,
  typeLabel,
  className,
}: {
  src?: string | null;
  title: string;
  typeLabel: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const safe = sanitizeUrl(src);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-bg-secondary",
        className
      )}
    >
      {safe && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safe}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-bg-elevated to-bg-secondary px-3 text-center">
          <Layers className="h-5 w-5 text-accent-sky/70" />
          <span className="line-clamp-1 text-[11px] font-medium text-text-muted">
            {typeLabel}
          </span>
        </div>
      )}
    </div>
  );
}

function InlineActions({
  project,
  isAuthenticated,
  verifiedLikes,
}: {
  project: RankedProject;
  isAuthenticated: boolean;
  verifiedLikes: number;
}) {
  const [liked, setLiked] = React.useState(Boolean(project.user_has_liked));
  const [likeDelta, setLikeDelta] = React.useState(0);
  const [bookmarked, setBookmarked] = React.useState(Boolean(project.user_has_bookmarked));
  const [busy, setBusy] = React.useState(false);

  const displayedLikes = Math.max(0, verifiedLikes + likeDelta);

  async function onLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || busy) return;
    setBusy(true);
    const prev = liked;
    setLiked(!prev);
    setLikeDelta((d) => d + (prev ? -1 : 1));
    const res = await toggleLikeAction(project.id);
    if (!res.ok) {
      setLiked(prev);
      setLikeDelta((d) => d + (prev ? 1 : -1));
    }
    setBusy(false);
  }

  async function onBookmark(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || busy) return;
    setBusy(true);
    const prev = bookmarked;
    setBookmarked(!prev);
    const res = await toggleBookmarkAction(project.id);
    if (!res.ok) setBookmarked(prev);
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-3 text-xs tabular-nums text-text-subtle">
      <span className="inline-flex items-center gap-1" title="Deduplicated views">
        <Eye className="h-3.5 w-3.5" />
        {formatCompactNumber(project.signals.viewsCount)}
      </span>

      {isAuthenticated ? (
        <button
          type="button"
          onClick={onLike}
          aria-label={liked ? "Unlike project" : "Like project"}
          title="Verified non-team likes"
          className={cn(
            "inline-flex items-center gap-1 transition-colors cursor-pointer",
            liked ? "text-error" : "hover:text-text-main"
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
          {formatCompactNumber(displayedLikes)}
        </button>
      ) : (
        <span className="inline-flex items-center gap-1" title="Verified non-team likes">
          <Heart className="h-3.5 w-3.5" />
          {formatCompactNumber(displayedLikes)}
        </span>
      )}

      {isAuthenticated ? (
        <button
          type="button"
          onClick={onBookmark}
          aria-label={bookmarked ? "Remove bookmark" : "Bookmark project"}
          title="Saved bookmarks"
          className={cn(
            "inline-flex items-center gap-1 transition-colors cursor-pointer",
            bookmarked ? "text-accent" : "hover:text-text-main"
          )}
        >
          <Bookmark className={cn("h-3.5 w-3.5", bookmarked && "fill-current")} />
          {formatCompactNumber(project.signals.bookmarksCount)}
        </button>
      ) : (
        <span className="inline-flex items-center gap-1" title="Saved bookmarks">
          <Bookmark className="h-3.5 w-3.5" />
          {formatCompactNumber(project.signals.bookmarksCount)}
        </span>
      )}

      <span className="hidden sm:inline-flex items-center gap-1" title="Unique peer commenters">
        <MessageSquare className="h-3.5 w-3.5" />
        {formatCompactNumber(project.signals.uniqueCommenters)}
      </span>

      {project.signals.avgRating !== null && (
        <span
          className="hidden sm:inline-flex items-center gap-1 text-text-main"
          title={`Peer rating (${project.signals.uniqueReviewers} reviewer${project.signals.uniqueReviewers === 1 ? "" : "s"}, Bayesian smoothed ${project.signals.bayesianRating?.toFixed(2)})`}
        >
          <Star className="h-3.5 w-3.5 text-accent fill-accent/20" />
          {project.signals.avgRating.toFixed(1)}
        </span>
      )}
    </div>
  );
}

function TopProjectCard({
  project,
  tab,
  isAuthenticated,
}: {
  project: RankedProject;
  tab: TrendingTab;
  isAuthenticated: boolean;
}) {
  const rankLabel = String(project.rank).padStart(2, "0");
  const isFirst = project.rank === 1;
  const creatorName = project.owner?.full_name || "Student Builder";
  const publishRef = project.published_at || project.created_at;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border bg-bg-card transition-colors duration-150",
        isFirst
          ? "border-accent/45 hover:border-accent/70"
          : "border-border-subtle hover:border-accent/40"
      )}
    >
      <Link href={`/projects/${project.slug}`} className="relative block">
        <ProjectThumbnail
          src={project.cover_image_url}
          title={project.title}
          typeLabel={project.project_type}
          className="aspect-[16/9] w-full"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border border-border-main/80 bg-bg-main/85 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums backdrop-blur-sm",
              rankAccent(project.rank)
            )}
          >
            #{rankLabel}
          </span>
          {tab !== "newest" ? (
            <span className="rounded-lg border border-border-main/80 bg-bg-main/85 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-accent-sky backdrop-blur-sm">
              {project.signals.score.toFixed(1)} pts
            </span>
          ) : (
            <span className="rounded-lg border border-border-main/80 bg-bg-main/85 px-2.5 py-1 text-[11px] font-medium text-text-muted backdrop-blur-sm">
              {formatRelativeTime(publishRef)}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[11.5px] text-text-muted">
          <span className="truncate text-accent-sky">
            {project.category?.name || project.project_type}
          </span>
          <span aria-hidden="true" className="text-text-subtle">
            ·
          </span>
          <span className="truncate">{project.project_type}</span>
        </div>

        <Link
          href={`/projects/${project.slug}`}
          className="mt-1.5 block text-base font-semibold tracking-[-0.01em] text-text-main transition-colors group-hover:text-accent line-clamp-1"
        >
          {project.title}
        </Link>

        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-text-muted">
          {project.tagline}
        </p>

        <div className="mt-auto pt-4 border-t border-border-subtle/80 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar
                src={project.owner?.avatar_url}
                name={creatorName}
                size="xs"
                className="h-5 w-5 text-[9px]"
              />
              <span className="truncate text-xs font-medium text-text-muted">
                {creatorName}
              </span>
            </div>
            <Link
              href={`/projects/${project.slug}`}
              className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-text-subtle hover:text-accent transition-colors"
            >
              View
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <InlineActions
            project={project}
            isAuthenticated={isAuthenticated}
            verifiedLikes={project.signals.verifiedLikes}
          />
        </div>
      </div>
    </article>
  );
}

function LeaderboardRow({
  project,
  tab,
  isAuthenticated,
}: {
  project: RankedProject;
  tab: TrendingTab;
  isAuthenticated: boolean;
}) {
  const rankLabel = String(project.rank).padStart(2, "0");
  const creatorName = project.owner?.full_name || "Student Builder";
  const publishRef = project.published_at || project.created_at;

  return (
    <article className="group flex flex-col gap-4 border-b border-border-subtle/80 px-4 py-4 last:border-b-0 transition-colors hover:bg-surface-hover/50 sm:flex-row sm:items-center sm:px-5">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <span
          className={cn(
            "w-8 shrink-0 font-mono text-sm font-semibold tabular-nums",
            rankAccent(project.rank)
          )}
        >
          {rankLabel}
        </span>

        <Link
          href={`/projects/${project.slug}`}
          className="hidden sm:block shrink-0 w-24 rounded-lg overflow-hidden border border-border-subtle"
        >
          <ProjectThumbnail
            src={project.cover_image_url}
            title={project.title}
            typeLabel={project.project_type}
            className="aspect-[16/10] w-full"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link
              href={`/projects/${project.slug}`}
              className="truncate text-[14.5px] font-semibold tracking-[-0.01em] text-text-main transition-colors group-hover:text-accent"
            >
              {project.title}
            </Link>
            <span className="text-xs text-text-subtle">
              {project.category?.name || project.project_type}
            </span>
          </div>

          <p className="mt-0.5 line-clamp-1 text-[13px] text-text-muted">
            {project.tagline}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-text-muted">
              <Avatar
                src={project.owner?.avatar_url}
                name={creatorName}
                size="xs"
                className="h-4 w-4 text-[8px]"
              />
              <span className="truncate">{creatorName}</span>
            </div>

            <InlineActions
              project={project}
              isAuthenticated={isAuthenticated}
              verifiedLikes={project.signals.verifiedLikes}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 pl-12 sm:pl-0 sm:flex-col sm:items-end sm:justify-center sm:gap-1 shrink-0">
        {tab !== "newest" ? (
          <>
            <span className="font-mono text-sm font-semibold tabular-nums text-accent-sky">
              {project.signals.score.toFixed(1)}
              <span className="ml-1 text-[11px] font-normal text-text-subtle">pts</span>
            </span>
            <span className="text-[11px] tabular-nums text-text-subtle">
              {tab === "today"
                ? `${project.signals.recentLikes} like${project.signals.recentLikes === 1 ? "" : "s"} / 24h`
                : tab === "week"
                ? `${project.signals.recentLikes} like${project.signals.recentLikes === 1 ? "" : "s"} / 7d`
                : `${project.signals.verifiedLikes} verified`}
            </span>
          </>
        ) : (
          <span className="text-xs font-medium text-text-muted whitespace-nowrap">
            {formatRelativeTime(publishRef)}
          </span>
        )}
      </div>
    </article>
  );
}

export function TrendingBoard({
  tab,
  activeCategory,
  categories,
  projects,
  totalEligible,
  windowFallback,
  isAuthenticated,
  supabaseConfigured,
}: TrendingBoardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTabMeta = TAB_CONFIG.find((t) => t.id === tab) || TAB_CONFIG[0];

  function updateQuery(nextTab: TrendingTab, nextCategory: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === "today") {
      params.delete("tab");
    } else {
      params.set("tab", nextTab);
    }
    if (nextCategory) {
      params.set("category", nextCategory);
    } else {
      params.delete("category");
    }
    const qs = params.toString();
    router.push(qs ? `/trending?${qs}` : "/trending");
  }

  const showSpotlight = projects.length >= 3;
  const topThree = showSpotlight ? projects.slice(0, 3) : [];
  const restProjects = showSpotlight ? projects.slice(3) : projects;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-col gap-5 border-b border-border-subtle pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-accent-sky uppercase">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Community Leaderboard</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-text-main sm:text-4xl">
            Trending Projects
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-text-muted sm:text-[15px]">
            {activeTabMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link href="/explore" className={buttonClasses("secondary", "sm")}>
            Explore All
          </Link>
          <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
            <Plus className="h-4 w-4" />
            <span>Showcase Project</span>
          </Link>
        </div>
      </header>

      {/* Ranking Tabs */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Leaderboard ranking categories"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {TAB_CONFIG.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => updateQuery(item.id, activeCategory)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm",
                  active
                    ? "border-accent/55 bg-accent/15 text-accent"
                    : "border-border-subtle bg-bg-card text-text-muted hover:border-border-main hover:text-text-main"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {totalEligible > 0 && (
          <p className="text-xs tabular-nums text-text-subtle shrink-0">
            Ranking <strong className="font-medium text-text-main">{projects.length}</strong> of{" "}
            <strong className="font-medium text-text-main">{totalEligible}</strong> published{" "}
            {totalEligible === 1 ? "project" : "projects"}
          </p>
        )}
      </div>

      {/* Category Filter Row */}
      {categories.length > 0 && (
        <nav
          aria-label="Filter leaderboard by category"
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => updateQuery(tab, null)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              !activeCategory
                ? "border-border-main bg-bg-elevated text-text-main"
                : "border-border-subtle bg-bg-main text-text-muted hover:border-border-main hover:text-text-main"
            )}
          >
            All Domains
          </button>
          {categories.map((cat) => {
            const active = activeCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateQuery(tab, active ? null : cat.slug)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-border-main bg-bg-elevated text-text-main"
                    : "border-border-subtle bg-bg-main text-text-muted hover:border-border-main hover:text-text-main"
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </nav>
      )}

      {/* Window Fallback Notice */}
      {windowFallback && projects.length > 0 && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-border-main bg-bg-secondary/70 px-4 py-3 text-xs leading-relaxed text-text-muted"
        >
          No new likes, comments, reviews, or launches occurred in the{" "}
          {tab === "today" ? "last 24 hours" : "last 7 days"}. Showing top published projects by
          overall verified score until fresh activity arrives.
        </div>
      )}

      {/* Leaderboard Content */}
      <section className="mt-6" aria-label={activeTabMeta.label}>
        {projects.length === 0 ? (
          <EmptyState
            icon={activeTabMeta.icon}
            title={
              !supabaseConfigured
                ? "Leaderboard waiting for database connection"
                : activeCategory
                ? "No ranked projects in this category yet"
                : "No published projects ranked yet"
            }
            description={
              !supabaseConfigured
                ? "Connect Supabase environment variables to load live student project rankings."
                : activeCategory
                ? "Try viewing all domains, or be the first student to showcase a project in this category."
                : "Once students publish projects and the community begins liking, bookmarking, and reviewing them, live rankings will appear here automatically."
            }
            action={
              activeCategory ? (
                <button
                  type="button"
                  onClick={() => updateQuery(tab, null)}
                  className={buttonClasses("secondary", "sm")}
                >
                  View All Domains
                </button>
              ) : (
                <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
                  <Plus className="h-4 w-4" />
                  <span>Showcase First Project</span>
                </Link>
              )
            }
          />
        ) : (
          <div className="space-y-6">
            {showSpotlight && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {topThree.map((project) => (
                  <TopProjectCard
                    key={project.id}
                    project={project}
                    tab={tab}
                    isAuthenticated={isAuthenticated}
                  />
                ))}
              </div>
            )}

            {restProjects.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-border-subtle bg-bg-card">
                <div className="flex items-center justify-between border-b border-border-subtle bg-bg-secondary/50 px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-text-subtle sm:px-5">
                  <span>{showSpotlight ? "Remaining Rankings" : "Ranked Projects"}</span>
                  <span>{tab === "newest" ? "Published" : "Fair Score"}</span>
                </div>
                <div>
                  {restProjects.map((project) => (
                    <LeaderboardRow
                      key={project.id}
                      project={project}
                      tab={tab}
                      isAuthenticated={isAuthenticated}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Anti-Manipulation Transparency Section */}
      <section className="mt-14 rounded-2xl border border-border-subtle bg-bg-secondary/40 p-6 sm:p-8">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.01em] text-text-main">
              How Fair Ranking Works
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Rankings are calculated directly from live Supabase records with built-in safeguards against vote manipulation.
            </p>
          </div>
          <Link
            href="/guidelines"
            className="text-xs font-medium text-accent-sky hover:underline whitespace-nowrap shrink-0"
          >
            Community guidelines
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FAIR_RANKING_RULES.map((rule) => {
            const Icon = rule.icon;
            return (
              <div key={rule.title} className="space-y-2">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card text-accent">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-text-main">{rule.title}</h3>
                <p className="text-xs leading-relaxed text-text-muted">{rule.body}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
