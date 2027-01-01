import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DEFAULT_CATEGORIES, PAGE_SIZE } from "@/lib/constants";
import type { Category, Project, Technology } from "@/lib/types";

export interface ExploreFilters {
  q?: string;
  category?: string;
  type?: string;
  tech?: string;
  status?: string;
  teamMode?: "all" | "team" | "solo";
  sort?: "latest" | "updated" | "views" | "likes" | "bookmarks";
  page?: number;
}

const PROJECT_SELECT = `
  *,
  owner:profiles!projects_owner_id_fkey(id, username, full_name, avatar_url, headline, bio, institution, education, github_url, linkedin_url, website_url),
  category:categories(id, name, slug),
  project_technologies(technology:technologies(id, name, slug, category))
`;

function mapProjectRow(row: Record<string, unknown>): Project {
  const pt = (row.project_technologies as Array<{ technology: Technology }> | undefined) || [];
  return {
    ...(row as unknown as Project),
    technologies: pt.map((x) => x.technology).filter(Boolean),
  };
}

function orderCategories(list: Category[]): Category[] {
  const ordered = [...list];
  const webIdx = ordered.findIndex(
    (c) => c.slug === "web-development" || c.name.toLowerCase().includes("web development")
  );
  const appIdx = ordered.findIndex(
    (c) => c.slug === "app-development" || c.name.toLowerCase().includes("app development")
  );
  if (webIdx > -1 && appIdx > -1 && webIdx > appIdx) {
    const [webCat] = ordered.splice(webIdx, 1);
    ordered.splice(appIdx, 0, webCat);
  }
  return ordered;
}

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isSupabaseConfigured()) {
    return orderCategories(
      DEFAULT_CATEGORIES.map((c, idx) => ({
        id: `default-cat-${idx}`,
        name: c.name,
        slug: c.slug,
        description: c.description,
        is_active: true,
        created_at: "",
      }))
    );
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("name");
    return orderCategories((data as Category[]) || []);
  } catch {
    return [];
  }
});

export const getTechnologies = cache(async (): Promise<Technology[]> => {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("technologies").select("*").order("name");
    return (data as Technology[]) || [];
  } catch {
    return [];
  }
});

export async function getFeaturedProjects(limit = 6): Promise<Project[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select(PROJECT_SELECT)
      .eq("visibility", "public")
      .eq("is_draft", false)
      .eq("is_archived", false)
      .eq("is_featured", true)
      .order("published_at", { ascending: false })
      .limit(limit);

    if (data && data.length > 0) {
      return data.map((r) => mapProjectRow(r as Record<string, unknown>));
    }

    // Fallback to latest public projects so the section stays useful on fresh launches
    const { data: latest } = await supabase
      .from("projects")
      .select(PROJECT_SELECT)
      .eq("visibility", "public")
      .eq("is_draft", false)
      .eq("is_archived", false)
      .order("published_at", { ascending: false })
      .limit(limit);

    return (latest || []).map((r) => mapProjectRow(r as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function searchProjects(filters: ExploreFilters): Promise<{
  projects: Project[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const page = Math.max(1, filters.page || 1);
  if (!isSupabaseConfigured()) {
    return { projects: [], total: 0, page, totalPages: 1 };
  }

  try {
    const supabase = await createClient();
    let categoryId: string | null = null;
    if (filters.category) {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", filters.category)
        .maybeSingle();
      categoryId = cat?.id ?? null;
      if (!categoryId) {
        return { projects: [], total: 0, page, totalPages: 1 };
      }
    }

    let projectIdsByTech: string[] | null = null;
    if (filters.tech) {
      const { data: tech } = await supabase
        .from("technologies")
        .select("id")
        .eq("slug", filters.tech)
        .maybeSingle();
      if (!tech) return { projects: [], total: 0, page, totalPages: 1 };
      const { data: links } = await supabase
        .from("project_technologies")
        .select("project_id")
        .eq("technology_id", tech.id);
      projectIdsByTech = (links || []).map((l) => l.project_id);
      if (projectIdsByTech.length === 0) {
        return { projects: [], total: 0, page, totalPages: 1 };
      }
    }

    let query = supabase
      .from("projects")
      .select(PROJECT_SELECT, { count: "exact" })
      .eq("visibility", "public")
      .eq("is_draft", false)
      .eq("is_archived", false);

    if (categoryId) query = query.eq("category_id", categoryId);
    if (filters.type) query = query.eq("project_type", filters.type);
    if (filters.status) query = query.eq("status", filters.status);
    if (projectIdsByTech) query = query.in("id", projectIdsByTech);

    if (filters.q && filters.q.trim()) {
      const safeQ = filters.q.trim().replace(/[,()]/g, " ");
      query = query.or(
        `title.ilike.%${safeQ}%,tagline.ilike.%${safeQ}%,description.ilike.%${safeQ}%,project_type.ilike.%${safeQ}%`
      );
    }

    switch (filters.sort) {
      case "updated":
        query = query.order("updated_at", { ascending: false });
        break;
      case "views":
        query = query.order("views_count", { ascending: false });
        break;
      case "likes":
        query = query.order("likes_count", { ascending: false });
        break;
      case "bookmarks":
        query = query.order("bookmarks_count", { ascending: false });
        break;
      default:
        query = query.order("published_at", { ascending: false, nullsFirst: false });
        break;
    }

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, count } = await query.range(from, to);

    let projects = (data || []).map((r) => mapProjectRow(r as Record<string, unknown>));

    if (filters.teamMode === "team" || filters.teamMode === "solo") {
      if (projects.length > 0) {
        const { data: contribs } = await supabase
          .from("project_contributors")
          .select("project_id")
          .in(
            "project_id",
            projects.map((p) => p.id)
          )
          .eq("invitation_status", "accepted");
        const teamSet = new Set((contribs || []).map((c) => c.project_id));
        projects = projects.filter((p) =>
          filters.teamMode === "team" ? teamSet.has(p.id) : !teamSet.has(p.id)
        );
      }
    }

    const total = count ?? projects.length;
    return {
      projects,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  } catch {
    return { projects: [], total: 0, page, totalPages: 1 };
  }
}

export async function getProjectBySlug(slug: string, currentUserId?: string | null) {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data: raw } = await supabase
      .from("projects")
      .select(PROJECT_SELECT)
      .eq("slug", slug)
      .maybeSingle();

    if (!raw) return null;
    const project = mapProjectRow(raw as Record<string, unknown>);

    const [
      { data: media },
      { data: contributors },
      { data: reviews },
      { data: comments },
      { data: related },
      likedRes,
      bookmarkedRes,
    ] = await Promise.all([
      supabase
        .from("project_media")
        .select("*")
        .eq("project_id", project.id)
        .order("display_order"),
      supabase
        .from("project_contributors")
        .select(
          "id, project_id, user_id, role, contribution_description, invitation_status, invited_by, invited_at, accepted_at, profile:profiles!project_contributors_user_id_fkey(id, username, full_name, avatar_url, headline, institution)"
        )
        .eq("project_id", project.id)
        .order("accepted_at", { ascending: false, nullsFirst: false }),
      supabase
        .from("reviews")
        .select(
          "*, reviewer:profiles!reviews_reviewer_id_fkey(id, username, full_name, avatar_url, headline, institution), ratings:review_ratings(*)"
        )
        .eq("project_id", project.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("comments")
        .select(
          "*, author:profiles!comments_user_id_fkey(id, username, full_name, avatar_url, headline)"
        )
        .eq("project_id", project.id)
        .order("created_at", { ascending: true }),
      project.category_id
        ? supabase
            .from("projects")
            .select(PROJECT_SELECT)
            .eq("category_id", project.category_id)
            .eq("visibility", "public")
            .eq("is_draft", false)
            .eq("is_archived", false)
            .neq("id", project.id)
            .limit(3)
        : Promise.resolve({ data: [] }),
      currentUserId
        ? supabase
            .from("project_likes")
            .select("id")
            .eq("project_id", project.id)
            .eq("user_id", currentUserId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      currentUserId
        ? supabase
            .from("bookmarks")
            .select("id")
            .eq("project_id", project.id)
            .eq("user_id", currentUserId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    project.media = (media || []) as Project["media"];
    project.contributors = (contributors || []) as unknown as Project["contributors"];
    project.user_has_liked = Boolean(likedRes.data);
    project.user_has_bookmarked = Boolean(bookmarkedRes.data);

    // Safely load optional contact (0006) and social (0008) columns independently
    if (project.owner) {
      const [contactRes, socialRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("contact_email, whatsapp_number")
          .eq("id", project.owner_id)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("instagram_url, twitter_url, youtube_url")
          .eq("id", project.owner_id)
          .maybeSingle(),
      ]);
      if (!contactRes.error && contactRes.data) {
        project.owner.contact_email =
          (contactRes.data as { contact_email?: string | null }).contact_email ?? null;
        project.owner.whatsapp_number =
          (contactRes.data as { whatsapp_number?: string | null }).whatsapp_number ?? null;
      }
      if (!socialRes.error && socialRes.data) {
        project.owner.instagram_url =
          (socialRes.data as { instagram_url?: string | null }).instagram_url ?? null;
        project.owner.twitter_url =
          (socialRes.data as { twitter_url?: string | null }).twitter_url ?? null;
        project.owner.youtube_url =
          (socialRes.data as { youtube_url?: string | null }).youtube_url ?? null;
      }
    }

    return {
      project,
      reviews: reviews || [],
      comments: comments || [],
      related: (related || []).map((r) => mapProjectRow(r as Record<string, unknown>)),
    };
  } catch {
    return null;
  }
}

export const getUserProjects = cache(async (userId: string): Promise<Project[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });
  return (data || []).map((r) => mapProjectRow(r as Record<string, unknown>));
});

export async function getUserBookmarkedProjects(userId: string): Promise<Project[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookmarks")
    .select(`project:projects(${PROJECT_SELECT})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (!data) return [];
  return data
    .map((row) => (row as unknown as { project: Record<string, unknown> | null }).project)
    .filter((p): p is Record<string, unknown> => Boolean(p))
    .map((p) => mapProjectRow(p));
}
