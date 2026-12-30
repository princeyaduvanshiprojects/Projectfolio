import * as React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TrendingBoard } from "@/components/trending/trending-board";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories } from "@/lib/queries/projects";
import { getTrendingLeaderboard, parseTrendingTab } from "@/lib/queries/trending";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Trending Projects Leaderboard",
  description:
    "Discover top student engineering and technology projects ranked fairly by verified engagement, peer reviews, and freshness.",
};

export default async function TrendingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const tab = parseTrendingTab(sp.tab);
  const category = sp.category?.trim() || null;

  const [{ userId, supabaseConfigured }, categories] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
  ]);

  const leaderboard = await getTrendingLeaderboard({
    tab,
    category,
    currentUserId: userId,
    limit: 30,
  });

  return (
    <div className="min-h-screen flex flex-col bg-bg-main">
      <Navbar />
      <main className="flex-1">
        <React.Suspense
          fallback={
            <div className="mx-auto max-w-[1400px] px-6 py-24 text-center text-sm text-text-muted">
              Loading leaderboard...
            </div>
          }
        >
          <TrendingBoard
            tab={leaderboard.tab}
            activeCategory={leaderboard.category}
            categories={categories}
            projects={leaderboard.projects}
            totalEligible={leaderboard.totalEligible}
            windowFallback={leaderboard.windowFallback}
            isAuthenticated={leaderboard.isAuthenticated}
            supabaseConfigured={supabaseConfigured}
          />
        </React.Suspense>
      </main>
      <Footer />
    </div>
  );
}
