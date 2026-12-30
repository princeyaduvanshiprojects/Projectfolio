import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Project, Technology } from "@/lib/types";

export type TrendingTab = "today" | "week" | "appreciated" | "newest";

export interface RankingSignals {
  score: number;
  verifiedLikes: number;
  recentLikes: number;
  filteredTeamLikes: number;
  uniqueCommenters: number;
  recentCommenters: number;
  uniqueReviewers: number;
  recentReviewers: number;
  avgRating: number | null;
  bayesianRating: number | null;
  bookmarksCount: number;
  viewsCount: number;
  isRecentLaunch: boolean;
}

export interface RankedProject extends Project {
  rank: number;
  signals: RankingSignals;
}

export interface TrendingLeaderboardResult {
  tab: TrendingTab;
  category: string | null;
  projects: RankedProject[];
  totalEligible: number;
  windowFallback: boolean;
  isAuthenticated: boolean;
}

const PROJECT_SELECT = `
  *,
  owner:profiles!projects_owner_id_fkey(id, username, full_name, avatar_url, headline, institution, education),
  category:categories(id, name, slug),
  project_technologies(technology:technologies(id, name, slug, category))
`;

const HOUR_MS = 1000 * 60 * 60;
const DAY_MS = HOUR_MS * 24;
const WEEK_MS = DAY_MS * 7;

// Bayesian smoothing constants so one 5-star review cannot outrank consistent peer ratings.
const BAYESIAN_MIN_REVIEWS = 3;
const BAYESIAN_PRIOR_MEAN = 3.5;

export function parseTrendingTab(raw?: string | null): TrendingTab {
  if (raw === "week" || raw === "appreciated" || raw === "newest" || raw === "today") {
    return raw;
  }
  return "today";
}

function mapProjectRow(row: Record<string, unknown>): Project {
  const pt = (row.project_technologies as Array<{ technology: Technology }> | undefined) || [];
  return {
    ...(row as unknown as Project),
    technologies: pt.map((x) => x.technology).filter(Boolean),
  };
}

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

function computeBayesianRating(ratings: number[]): {
  avgRating: number | null;
  bayesianRating: number | null;
} {
  if (ratings.length === 0) {
    return { avgRating: null, bayesianRating: null };
  }
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  const avg = sum / ratings.length;
  const bayesian =
    (ratings.length / (ratings.length + BAYESIAN_MIN_REVIEWS)) * avg +
    (BAYESIAN_MIN_REVIEWS / (ratings.length + BAYESIAN_MIN_REVIEWS)) * BAYESIAN_PRIOR_MEAN;
  return {
    avgRating: Math.round(avg * 10) / 10,
    bayesianRating: Math.round(bayesian * 100) / 100,
  };
}

interface SignalAccumulator {
  verifiedLikeUsers: Set<string>;
  likes24hUsers: Set<string>;
  likes7dUsers: Set<string>;
  filteredTeamLikeCount: number;
  commentUsers: Set<string>;
  comments24hUsers: Set<string>;
  comments7dUsers: Set<string>;
  reviewUsers: Set<string>;
  reviews24hUsers: Set<string>;
  reviews7dUsers: Set<string>;
  reviewRatingsByUser: Map<string, number>;
}

function createAccumulator(): SignalAccumulator {
  return {
    verifiedLikeUsers: new Set(),
    likes24hUsers: new Set(),
    likes7dUsers: new Set(),
    filteredTeamLikeCount: 0,
    commentUsers: new Set(),
    comments24hUsers: new Set(),
    comments7dUsers: new Set(),
    reviewUsers: new Set(),
    reviews24hUsers: new Set(),
    reviews7dUsers: new Set(),
    reviewRatingsByUser: new Map(),
  };
}

export async function getTrendingLeaderboard(options: {
  tab: TrendingTab;
  category?: string | null;
  currentUserId?: string | null;
  limit?: number;
}): Promise<TrendingLeaderboardResult> {
  const { tab, category = null, currentUserId = null, limit = 30 } = options;

  if (!isSupabaseConfigured()) {
    return {
      tab,
      category,
      projects: [],
      totalEligible: 0,
      windowFallback: false,
      isAuthenticated: Boolean(currentUserId),
    };
  }

  try {
    const supabase = await createClient();

    let categoryId: string | null = null;
    if (category) {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", category)
        .maybeSingle();
      categoryId = cat?.id ?? null;
      if (!categoryId) {
        return {
          tab,
          category,
          projects: [],
          totalEligible: 0,
          windowFallback: false,
          isAuthenticated: Boolean(currentUserId),
        };
      }
    }

    let projectQuery = supabase
      .from("projects")
      .select(PROJECT_SELECT)
      .eq("visibility", "public")
      .eq("is_draft", false)
      .eq("is_archived", false);

    if (categoryId) {
      projectQuery = projectQuery.eq("category_id", categoryId);
    }

    // Fetch a generous candidate pool so fair scoring is computed across active & recent builds.
    const { data: rawProjects, error: projectsError } = await projectQuery
      .order(tab === "newest" ? "published_at" : "updated_at", {
        ascending: false,
        nullsFirst: false,
      })
      .limit(200);

    if (projectsError) {
      console.error("[trending] failed to load projects", {
        code: projectsError.code,
        message: projectsError.message,
      });
      return {
        tab,
        category,
        projects: [],
        totalEligible: 0,
        windowFallback: false,
        isAuthenticated: Boolean(currentUserId),
      };
    }

    const projects = (rawProjects || []).map((r) =>
      mapProjectRow(r as Record<string, unknown>)
    );

    if (projects.length === 0) {
      return {
        tab,
        category,
        projects: [],
        totalEligible: 0,
        windowFallback: false,
        isAuthenticated: Boolean(currentUserId),
      };
    }

    const projectIds = projects.map((p) => p.id);

    // Query only RLS-safe public tables:
    // - project_contributors (accepted members only) to exclude teammate votes
    // - project_likes (public SELECT) for deduplicated & windowed appreciation
    // - comments (public SELECT) capped to 1 signal per unique non-team commenter
    // - reviews (public SELECT) for Bayesian-smoothed peer ratings & recent reviews
    // - bookmarks is private (user_id = auth.uid()), so global save signal uses projects.bookmarks_count
    const [
      contributorsRes,
      likesRes,
      commentsRes,
      reviewsRes,
      myBookmarksRes,
    ] = await Promise.all([
      supabase
        .from("project_contributors")
        .select("project_id, user_id")
        .in("project_id", projectIds)
        .eq("invitation_status", "accepted"),
      supabase
        .from("project_likes")
        .select("project_id, user_id, created_at")
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
        .limit(5000),
      supabase
        .from("comments")
        .select("project_id, user_id, created_at")
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
        .limit(3000),
      supabase
        .from("reviews")
        .select("project_id, reviewer_id, overall_rating, created_at")
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
        .limit(2000),
      currentUserId
        ? supabase
            .from("bookmarks")
            .select("project_id")
            .eq("user_id", currentUserId)
            .in("project_id", projectIds)
        : Promise.resolve({ data: [] as Array<{ project_id: string }> }),
    ]);

    const teamByProject = new Map<string, Set<string>>();
    const accByProject = new Map<string, SignalAccumulator>();
    for (const p of projects) {
      teamByProject.set(p.id, new Set([p.owner_id]));
      accByProject.set(p.id, createAccumulator());
    }

    for (const c of contributorsRes.data || []) {
      if (c.user_id) {
        teamByProject.get(c.project_id)?.add(c.user_id);
      }
    }

    const now = Date.now();
    const myLikedProjects = new Set<string>();
    const myBookmarkedProjects = new Set<string>(
      (myBookmarksRes.data || []).map((b) => b.project_id)
    );

    // 1. Deduplicated, non-owner, non-teammate likes
    for (const like of likesRes.data || []) {
      if (currentUserId && like.user_id === currentUserId) {
        myLikedProjects.add(like.project_id);
      }
      const acc = accByProject.get(like.project_id);
      const team = teamByProject.get(like.project_id);
      if (!acc || !team || !like.user_id) continue;

      if (team.has(like.user_id)) {
        acc.filteredTeamLikeCount += 1;
        continue;
      }

      acc.verifiedLikeUsers.add(like.user_id);
      const ageMs = now - new Date(like.created_at).getTime();
      if (ageMs <= DAY_MS) acc.likes24hUsers.add(like.user_id);
      if (ageMs <= WEEK_MS) acc.likes7dUsers.add(like.user_id);
    }

    // 2. Comments capped at 1 signal per unique non-owner, non-teammate user
    for (const comment of commentsRes.data || []) {
      const acc = accByProject.get(comment.project_id);
      const team = teamByProject.get(comment.project_id);
      if (!acc || !team || !comment.user_id) continue;
      if (team.has(comment.user_id)) continue;

      acc.commentUsers.add(comment.user_id);
      const ageMs = now - new Date(comment.created_at).getTime();
      if (ageMs <= DAY_MS) acc.comments24hUsers.add(comment.user_id);
      if (ageMs <= WEEK_MS) acc.comments7dUsers.add(comment.user_id);
    }

    // 3. Peer reviews excluded for owner/teammates, deduplicated per unique reviewer
    for (const review of reviewsRes.data || []) {
      const acc = accByProject.get(review.project_id);
      const team = teamByProject.get(review.project_id);
      if (!acc || !team || !review.reviewer_id) continue;
      if (team.has(review.reviewer_id)) continue;

      acc.reviewUsers.add(review.reviewer_id);
      if (typeof review.overall_rating === "number" && Number.isFinite(review.overall_rating)) {
        // Keep the latest valid rating per reviewer to prevent dual-type inflation
        if (!acc.reviewRatingsByUser.has(review.reviewer_id)) {
          acc.reviewRatingsByUser.set(review.reviewer_id, review.overall_rating);
        }
      }
      const ageMs = now - new Date(review.created_at).getTime();
      if (ageMs <= DAY_MS) acc.reviews24hUsers.add(review.reviewer_id);
      if (ageMs <= WEEK_MS) acc.reviews7dUsers.add(review.reviewer_id);
    }

    const scored = projects.map((project) => {
      const acc = accByProject.get(project.id) || createAccumulator();
      const publishRef = project.published_at || project.created_at;
      const ageMs = Math.max(0, now - new Date(publishRef).getTime());
      const ageHours = ageMs / HOUR_MS;
      const ageDays = ageMs / DAY_MS;

      const verifiedLikes = acc.verifiedLikeUsers.size;
      const likes24h = acc.likes24hUsers.size;
      const likes7d = acc.likes7dUsers.size;
      const uniqueCommenters = acc.commentUsers.size;
      const comments24h = acc.comments24hUsers.size;
      const comments7d = acc.comments7dUsers.size;
      const uniqueReviewers = acc.reviewUsers.size;
      const reviews24h = acc.reviews24hUsers.size;
      const reviews7d = acc.reviews7dUsers.size;

      const ratings = Array.from(acc.reviewRatingsByUser.values());
      const { avgRating, bayesianRating } = computeBayesianRating(ratings);

      const viewsCount = Math.max(0, project.views_count || 0);
      const rawBookmarks = Math.max(0, project.bookmarks_count || 0);
      // Cap bookmarks influence relative to genuine non-team signals so isolated saves cannot dominate.
      const cappedBookmarks = Math.min(
        rawBookmarks,
        Math.max(5, verifiedLikes * 2 + uniqueReviewers * 3 + 5)
      );
      const logViews = Math.log1p(viewsCount);

      const qualityMultiplier =
        uniqueReviewers > 0 && bayesianRating !== null
          ? 1 + ((bayesianRating - 3.0) / 5.0) * 0.45
          : 1;

      let score = 0;
      let isInActiveWindow = true;

      if (tab === "today") {
        const recentActivity = likes24h + comments24h + reviews24h;
        isInActiveWindow = recentActivity > 0 || ageHours <= 24;
        const freshBoost = ageHours <= 24 ? 2.5 : 0;
        const momentum24h =
          likes24h * 4 + comments24h * 2.5 + reviews24h * 6 + freshBoost;
        // Gravity decay balances fresh launches against established builds earning new engagement today.
        const gravity = Math.pow(ageHours / 12 + 2, 0.6);
        score = ((momentum24h + logViews * 0.25) / gravity) * 10 * qualityMultiplier;
      } else if (tab === "week") {
        const recentActivity = likes7d + comments7d + reviews7d;
        isInActiveWindow = recentActivity > 0 || ageDays <= 7;
        const freshBoost = ageDays <= 7 ? 2.0 : 0;
        const momentum7d =
          likes7d * 4 +
          comments7d * 2.2 +
          reviews7d * 5.5 +
          freshBoost +
          (ageDays <= 7 ? cappedBookmarks * 1.5 + logViews * 0.8 : logViews * 0.35);
        const gravity = Math.pow(ageDays + 2, 0.55);
        score = (momentum7d / gravity) * 4 * qualityMultiplier;
      } else if (tab === "appreciated") {
        score =
          (verifiedLikes * 4 +
            cappedBookmarks * 2.5 +
            uniqueReviewers * 5 +
            uniqueCommenters * 2 +
            logViews * 1.15) *
          qualityMultiplier;
      } else {
        // Newest: purely chronological (published_at desc).
        score = new Date(publishRef).getTime();
      }

      const signals: RankingSignals = {
        score: tab === "newest" ? 0 : roundScore(score),
        verifiedLikes,
        recentLikes: tab === "today" ? likes24h : tab === "week" ? likes7d : verifiedLikes,
        filteredTeamLikes: acc.filteredTeamLikeCount,
        uniqueCommenters,
        recentCommenters: tab === "today" ? comments24h : tab === "week" ? comments7d : uniqueCommenters,
        uniqueReviewers,
        recentReviewers: tab === "today" ? reviews24h : tab === "week" ? reviews7d : uniqueReviewers,
        avgRating,
        bayesianRating,
        bookmarksCount: rawBookmarks,
        viewsCount,
        isRecentLaunch: tab === "today" ? ageHours <= 24 : ageDays <= 7,
      };

      return {
        project: {
          ...project,
          user_has_liked: myLikedProjects.has(project.id),
          user_has_bookmarked: myBookmarkedProjects.has(project.id),
        },
        signals,
        isInActiveWindow,
        publishTime: new Date(publishRef).getTime(),
      };
    });

    const sortEntries = (list: typeof scored) =>
      [...list].sort((a, b) => {
        if (tab === "newest") {
          return b.publishTime - a.publishTime;
        }
        if (b.signals.score !== a.signals.score) {
          return b.signals.score - a.signals.score;
        }
        if (b.signals.verifiedLikes !== a.signals.verifiedLikes) {
          return b.signals.verifiedLikes - a.signals.verifiedLikes;
        }
        if (b.signals.bookmarksCount !== a.signals.bookmarksCount) {
          return b.signals.bookmarksCount - a.signals.bookmarksCount;
        }
        return b.publishTime - a.publishTime;
      });

    let windowFallback = false;
    let pool = scored;
    if (tab === "today" || tab === "week") {
      const activePool = scored.filter((item) => item.isInActiveWindow);
      if (activePool.length > 0) {
        pool = activePool;
      } else {
        windowFallback = true;
        // Fall back honestly to overall fair score across published projects when no activity happened inside the window.
        pool = scored.map((item) => {
          const allTimeQuality =
            item.signals.uniqueReviewers > 0 && item.signals.bayesianRating !== null
              ? 1 + ((item.signals.bayesianRating - 3.0) / 5.0) * 0.45
              : 1;
          const fallbackScore =
            (item.signals.verifiedLikes * 4 +
              Math.min(
                item.signals.bookmarksCount,
                Math.max(5, item.signals.verifiedLikes * 2 + 5)
              ) *
                2 +
              item.signals.uniqueReviewers * 5 +
              item.signals.uniqueCommenters * 2 +
              Math.log1p(item.signals.viewsCount) * 1.1) *
            allTimeQuality;
          return {
            ...item,
            signals: {
              ...item.signals,
              score: roundScore(fallbackScore),
            },
          };
        });
      }
    }

    const ranked: RankedProject[] = sortEntries(pool)
      .slice(0, limit)
      .map((item, idx) => ({
        ...item.project,
        rank: idx + 1,
        signals: item.signals,
      }));

    return {
      tab,
      category,
      projects: ranked,
      totalEligible: projects.length,
      windowFallback,
      isAuthenticated: Boolean(currentUserId),
    };
  } catch (err) {
    console.error("[trending] unexpected error", {
      message: err instanceof Error ? err.message : "unknown error",
    });
    return {
      tab,
      category,
      projects: [],
      totalEligible: 0,
      windowFallback: false,
      isAuthenticated: Boolean(currentUserId),
    };
  }
}
