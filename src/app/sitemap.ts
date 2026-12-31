import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const SITE_URL = "https://projectfolio.store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/trending`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/categories`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/how-it-works`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/guidelines`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "monthly", priority: 0.3 },
  ];

  if (!isSupabaseConfigured()) {
    return staticRoutes;
  }

  try {
    const supabase = await createClient();
    const [projectsRes, categoriesRes, profilesRes] = await Promise.all([
      supabase
        .from("projects")
        .select("slug, updated_at")
        .eq("visibility", "public")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .order("updated_at", { ascending: false })
        .limit(500),
      supabase.from("categories").select("slug").eq("is_active", true),
      supabase
        .from("profiles")
        .select("username, updated_at")
        .eq("visibility", "public")
        .eq("is_suspended", false)
        .limit(500),
    ]);

    const categoryUrls: MetadataRoute.Sitemap = (categoriesRes.data || []).map((c) => ({
      url: `${SITE_URL}/categories/${c.slug}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    const projectUrls: MetadataRoute.Sitemap = (projectsRes.data || []).map((p) => ({
      url: `${SITE_URL}/projects/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const profileUrls: MetadataRoute.Sitemap = (profilesRes.data || []).map((u) => ({
      url: `${SITE_URL}/u/${u.username}`,
      lastModified: u.updated_at ? new Date(u.updated_at) : undefined,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

    return [...staticRoutes, ...categoryUrls, ...projectUrls, ...profileUrls];
  } catch {
    return staticRoutes;
  }
}
