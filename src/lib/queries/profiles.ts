import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile, ProfileStats, Project, ProjectContributor, Technology } from "@/lib/types";

export async function getFeaturedCreators(limit = 4): Promise<Profile[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("visibility", "public")
      .eq("is_suspended", false)
      .eq("onboarding_completed", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data as Profile[]) || [];
  } catch {
    return [];
  }
}

export async function getPublicProfileByUsername(
  username: string,
  viewerId?: string | null
): Promise<{
  profile: Profile;
  projects: Project[];
  contributions: ProjectContributor[];
  stats: ProfileStats;
  isFollowing: boolean;
} | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username.toLowerCase())
      .maybeSingle();

    if (!profileData) return null;
    const profile = profileData as Profile;

    const isOwner = viewerId === profile.id;
    let projQuery = supabase
      .from("projects")
      .select(
        `*,
         owner:profiles!projects_owner_id_fkey(id, username, full_name, avatar_url, headline, institution, education),
         category:categories(id, name, slug),
         project_technologies(technology:technologies(id, name, slug, category))`
      )
      .eq("owner_id", profile.id);
    if (!isOwner) {
      projQuery = projQuery.eq("is_draft", false).eq("visibility", "public");
    }

    const [
      { data: projectsRaw },
      { data: contributionsRaw },
      { count: followersCount },
      { count: followingCount },
      followCheck,
    ] = await Promise.all([
      projQuery.order("published_at", { ascending: false, nullsFirst: false }),
      supabase
        .from("project_contributors")
        .select(
          "*, project:projects(id, slug, title, tagline, cover_image_url, status, project_type)"
        )
        .eq("user_id", profile.id)
        .eq("invitation_status", "accepted")
        .order("accepted_at", { ascending: false }),
      supabase
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("following_id", profile.id),
      supabase
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("follower_id", profile.id),
      viewerId && viewerId !== profile.id
        ? supabase
            .from("follows")
            .select("id")
            .eq("follower_id", viewerId)
            .eq("following_id", profile.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const projects = (projectsRaw || []).map((row) => {
      const r = row as Record<string, unknown>;
      const pt = (r.project_technologies as Array<{ technology: Technology }> | undefined) || [];
      return {
        ...(r as unknown as Project),
        technologies: pt.map((x) => x.technology).filter(Boolean),
      };
    });

    const stats: ProfileStats = {
      projectsCount: projects.length,
      contributionsCount: (contributionsRaw || []).length,
      followersCount: followersCount ?? 0,
      followingCount: followingCount ?? 0,
      totalViews: projects.reduce((sum, p) => sum + (p.views_count || 0), 0),
      totalLikes: projects.reduce((sum, p) => sum + (p.likes_count || 0), 0),
      totalBookmarks: projects.reduce((sum, p) => sum + (p.bookmarks_count || 0), 0),
    };

    return {
      profile,
      projects,
      contributions: (contributionsRaw || []) as ProjectContributor[],
      stats,
      isFollowing: Boolean(followCheck.data),
    };
  } catch {
    return null;
  }
}
