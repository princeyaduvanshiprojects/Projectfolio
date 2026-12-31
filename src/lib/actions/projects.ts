"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { projectSchema } from "@/lib/validation";
import { sanitizeUrl, slugify } from "@/lib/utils";
import type { ActionResult } from "./auth";

async function generateUniqueSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  baseTitle: string,
  excludeId?: string
) {
  const base = slugify(baseTitle).slice(0, 80) || "student-project";
  let query = supabase
    .from("projects")
    .select("slug")
    .like("slug", `${base}%`)
    .limit(200);
  if (excludeId) query = query.neq("id", excludeId);

  const { data } = await query;
  const taken = new Set((data || []).map((row) => row.slug));
  if (!taken.has(base)) return base;

  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

async function resolveCustomTechnologies(
  supabase: Awaited<ReturnType<typeof createClient>>,
  customTechRaw?: string
): Promise<string[]> {
  if (!customTechRaw || !customTechRaw.trim()) return [];

  const uniqueBySlug = new Map<string, string>();
  for (const rawName of customTechRaw.split(",")) {
    const name = rawName.trim();
    if (name.length < 1 || name.length > 40) continue;
    const slug = slugify(name);
    if (!slug || uniqueBySlug.has(slug)) continue;
    uniqueBySlug.set(slug, name);
    if (uniqueBySlug.size >= 10) break;
  }

  const slugs = Array.from(uniqueBySlug.keys());
  if (slugs.length === 0) return [];

  const { data: existingRows } = await supabase
    .from("technologies")
    .select("id, slug")
    .in("slug", slugs);

  const existingBySlug = new Map<string, string>();
  for (const row of existingRows || []) {
    existingBySlug.set(row.slug, row.id);
  }

  const missing = slugs
    .filter((slug) => !existingBySlug.has(slug))
    .map((slug) => ({
      name: uniqueBySlug.get(slug)!,
      slug,
      category: "Other",
    }));

  if (missing.length > 0) {
    const { data: insertedRows } = await supabase
      .from("technologies")
      .upsert(missing, { onConflict: "slug", ignoreDuplicates: true })
      .select("id, slug");

    for (const row of insertedRows || []) {
      existingBySlug.set(row.slug, row.id);
    }

    // If any concurrent insert skipped via ignoreDuplicates, fetch remaining once
    const stillMissing = missing
      .map((m) => m.slug)
      .filter((slug) => !existingBySlug.has(slug));
    if (stillMissing.length > 0) {
      const { data: refetched } = await supabase
        .from("technologies")
        .select("id, slug")
        .in("slug", stillMissing);
      for (const row of refetched || []) {
        existingBySlug.set(row.slug, row.id);
      }
    }
  }

  return slugs
    .map((slug) => existingBySlug.get(slug))
    .filter((id): id is string => Boolean(id));
}

export async function createProjectAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }

  const parsed = projectSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message || "Please review the fields marked below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to publish a project." };

  const [slug, customTechIds] = await Promise.all([
    generateUniqueSlug(supabase, parsed.data.slug || parsed.data.title),
    resolveCustomTechnologies(supabase, parsed.data.custom_technologies),
  ]);
  const now = new Date().toISOString();

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      owner_id: user.id,
      slug,
      title: parsed.data.title,
      tagline: parsed.data.tagline,
      description: parsed.data.description,
      problem_statement: parsed.data.problem_statement || null,
      solution: parsed.data.solution || null,
      target_audience: parsed.data.target_audience || null,
      how_it_works: parsed.data.how_it_works || null,
      features: parsed.data.features || null,
      achievements: parsed.data.achievements || null,
      academic_context: parsed.data.academic_context || null,
      category_id: parsed.data.category_id || null,
      project_type: parsed.data.project_type,
      status: parsed.data.status,
      visibility: parsed.data.visibility,
      is_draft: parsed.data.is_draft,
      cover_image_url: sanitizeUrl(parsed.data.cover_image_url),
      github_url: sanitizeUrl(parsed.data.github_url),
      demo_url: sanitizeUrl(parsed.data.demo_url),
      documentation_url: sanitizeUrl(parsed.data.documentation_url),
      video_url: sanitizeUrl(parsed.data.video_url),
      paper_url: sanitizeUrl(parsed.data.paper_url),
      published_at: parsed.data.is_draft ? null : now,
    })
    .select("id, slug")
    .single();

  if (error || !project) {
    return { ok: false, error: error?.message || "Failed to create project." };
  }

  const allTechIds = Array.from(new Set([...parsed.data.technology_ids, ...customTechIds]));
  const safeGallery = parsed.data.gallery_urls
    .map((item) => ({
      url: sanitizeUrl(item.url),
      alt_text: item.alt_text?.trim() || "",
    }))
    .filter((item): item is { url: string; alt_text: string } => Boolean(item.url))
    .filter((item, idx, arr) => arr.findIndex((other) => other.url === item.url) === idx);

  const relationWrites: PromiseLike<unknown>[] = [];

  if (allTechIds.length > 0) {
    relationWrites.push(
      supabase
        .from("project_technologies")
        .insert(
          allTechIds.map((technology_id) => ({
            project_id: project.id,
            technology_id,
          }))
        )
        .then(({ error: techError }) => {
          if (techError) {
            console.error("[createProjectAction] project_technologies insert failed", {
              projectId: project.id,
              code: techError.code,
              message: techError.message,
            });
          }
        })
    );
  }

  if (safeGallery.length > 0) {
    relationWrites.push(
      supabase
        .from("project_media")
        .insert(
          safeGallery.map((item, idx) => ({
            project_id: project.id,
            media_url: item.url,
            media_type: "image",
            alt_text: item.alt_text || `${parsed.data.title} reference image ${idx + 1}`,
            display_order: idx,
          }))
        )
        .then(({ error: mediaError }) => {
          if (mediaError) {
            console.error("[createProjectAction] project_media insert failed", {
              projectId: project.id,
              code: mediaError.code,
              message: mediaError.message,
            });
          }
        })
    );
  }

  if (relationWrites.length > 0) {
    await Promise.all(relationWrites);
  }

  revalidatePath("/explore");
  revalidatePath("/trending");
  revalidatePath("/dashboard/projects");
  if (!parsed.data.is_draft && parsed.data.visibility === "public") {
    revalidatePath("/");
  }
  return { ok: true, data: project };
}

export async function updateProjectAction(
  projectId: string,
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }

  const parsed = projectSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message || "Please review the fields marked below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  const [{ data: existing }, customTechIds] = await Promise.all([
    supabase
      .from("projects")
      .select("id, owner_id, slug, published_at")
      .eq("id", projectId)
      .maybeSingle(),
    resolveCustomTechnologies(supabase, parsed.data.custom_technologies),
  ]);

  if (!existing || existing.owner_id !== user.id) {
    return { ok: false, error: "You do not have permission to edit this project." };
  }

  const slug =
    parsed.data.slug && parsed.data.slug !== existing.slug
      ? await generateUniqueSlug(supabase, parsed.data.slug, projectId)
      : existing.slug;

  const allTechIds = Array.from(new Set([...parsed.data.technology_ids, ...customTechIds]));
  const safeGallery = parsed.data.gallery_urls
    .map((item) => ({
      url: sanitizeUrl(item.url),
      alt_text: item.alt_text?.trim() || "",
    }))
    .filter((item): item is { url: string; alt_text: string } => Boolean(item.url))
    .filter((item, idx, arr) => arr.findIndex((other) => other.url === item.url) === idx);

  const replaceTechnologies = async () => {
    await supabase.from("project_technologies").delete().eq("project_id", projectId);
    if (allTechIds.length > 0) {
      await supabase.from("project_technologies").insert(
        allTechIds.map((technology_id) => ({
          project_id: projectId,
          technology_id,
        }))
      );
    }
  };

  const replaceMedia = async (): Promise<string | null> => {
    const { error: deleteMediaError } = await supabase
      .from("project_media")
      .delete()
      .eq("project_id", projectId);

    if (deleteMediaError) {
      console.error("[updateProjectAction] project_media delete failed", {
        projectId,
        code: deleteMediaError.code,
        message: deleteMediaError.message,
      });
      return "Project saved, but updating reference images failed.";
    }

    if (safeGallery.length > 0) {
      const { error: mediaError } = await supabase.from("project_media").insert(
        safeGallery.map((item, idx) => ({
          project_id: projectId,
          media_url: item.url,
          media_type: "image",
          alt_text: item.alt_text || `${parsed.data.title} reference image ${idx + 1}`,
          display_order: idx,
        }))
      );
      if (mediaError) {
        console.error("[updateProjectAction] project_media insert failed", {
          projectId,
          code: mediaError.code,
          message: mediaError.message,
        });
        return "Project saved, but some reference images could not be saved.";
      }
    }
    return null;
  };

  const [updateRes, , mediaWarning] = await Promise.all([
    supabase
      .from("projects")
      .update({
        slug,
        title: parsed.data.title,
        tagline: parsed.data.tagline,
        description: parsed.data.description,
        problem_statement: parsed.data.problem_statement || null,
        solution: parsed.data.solution || null,
        target_audience: parsed.data.target_audience || null,
        how_it_works: parsed.data.how_it_works || null,
        features: parsed.data.features || null,
        achievements: parsed.data.achievements || null,
        academic_context: parsed.data.academic_context || null,
        category_id: parsed.data.category_id || null,
        project_type: parsed.data.project_type,
        status: parsed.data.status,
        visibility: parsed.data.visibility,
        is_draft: parsed.data.is_draft,
        cover_image_url: sanitizeUrl(parsed.data.cover_image_url),
        github_url: sanitizeUrl(parsed.data.github_url),
        demo_url: sanitizeUrl(parsed.data.demo_url),
        documentation_url: sanitizeUrl(parsed.data.documentation_url),
        video_url: sanitizeUrl(parsed.data.video_url),
        paper_url: sanitizeUrl(parsed.data.paper_url),
        published_at: parsed.data.is_draft
          ? existing.published_at
          : existing.published_at || new Date().toISOString(),
      })
      .eq("id", projectId),
    replaceTechnologies(),
    replaceMedia(),
  ]);

  if (updateRes.error) return { ok: false, error: updateRes.error.message };
  if (mediaWarning) return { ok: false, error: mediaWarning };

  revalidatePath("/explore");
  revalidatePath("/trending");
  revalidatePath(`/projects/${slug}`);
  revalidatePath("/dashboard/projects");
  if (!parsed.data.is_draft && parsed.data.visibility === "public") {
    revalidatePath("/");
  }
  return { ok: true, data: { id: projectId, slug } };
}

export async function toggleArchiveProjectAction(
  projectId: string,
  archive: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({ is_archived: archive, status: archive ? "Archived" : "Completed" })
    .eq("id", projectId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/projects");
  revalidatePath("/explore");
  return { ok: true };
}

export async function deleteProjectAction(projectId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const { error } = await supabase.from("projects").delete().eq("id", projectId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function toggleLikeAction(
  projectId: string
): Promise<ActionResult<{ liked: boolean }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to like projects." };

  const { data: existing } = await supabase
    .from("project_likes")
    .select("id")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    await supabase.from("project_likes").delete().eq("id", existing.id);
    revalidatePath("/explore");
    return { ok: true, data: { liked: false } };
  }

  const { error } = await supabase
    .from("project_likes")
    .insert({ project_id: projectId, user_id: user.id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/explore");
  return { ok: true, data: { liked: true } };
}

export async function toggleBookmarkAction(
  projectId: string
): Promise<ActionResult<{ bookmarked: boolean }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to bookmark projects." };

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    await supabase.from("bookmarks").delete().eq("id", existing.id);
    revalidatePath("/dashboard/bookmarks");
    return { ok: true, data: { bookmarked: false } };
  }

  const { error } = await supabase
    .from("bookmarks")
    .insert({ project_id: projectId, user_id: user.id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/bookmarks");
  return { ok: true, data: { bookmarked: true } };
}

const VIEW_VISITOR_COOKIE = "pf_vid";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function hashVisitorKey(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

async function resolveAnonymousVisitorIdentifier(): Promise<string> {
  const cookieStore = await cookies();
  const existingCookie = cookieStore.get(VIEW_VISITOR_COOKIE)?.value?.trim();

  if (existingCookie && UUID_PATTERN.test(existingCookie)) {
    return hashVisitorKey(`c:${existingCookie}`);
  }

  // Read incoming browser headers before calling Supabase so PostgREST does not
  // fall back to the Next.js server's outbound IP and runtime user-agent.
  const headerStore = await headers();
  const ip =
    headerStore.get("cf-connecting-ip")?.trim() ||
    headerStore.get("x-real-ip")?.trim() ||
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";
  const ua = headerStore.get("user-agent")?.trim() || "";

  const newVisitorId = randomUUID();
  try {
    cookieStore.set(VIEW_VISITOR_COOKIE, newVisitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch {
    // Ignore when cookies cannot be mutated in the current context
  }

  // Prefer IP + UA before the cookie is echoed back so cookie-blocking clients
  // cannot bypass deduplication by refreshing repeatedly.
  if (ip) {
    return hashVisitorKey(`ip:${ip}|${ua}`);
  }

  return hashVisitorKey(`vid:${newVisitorId}`);
}

let warnedMissingViewTrackingConfig = false;

export type RecordProjectViewResult =
  | { recorded: true }
  | {
      recorded: false;
      reason:
        | "invalid_project"
        | "missing_config"
        | "lookup_failed"
        | "not_eligible"
        | "owner_self_view"
        | "rpc_failed"
        | "unexpected_error";
    };

export async function recordProjectViewAction(
  projectId: string
): Promise<RecordProjectViewResult> {
  if (!isSupabaseConfigured() || !UUID_PATTERN.test(projectId)) {
    return { recorded: false, reason: "invalid_project" };
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceRoleKey || !supabaseUrl) {
    // Fail closed until server-only SUPABASE_SERVICE_ROLE_KEY is configured,
    // since increment_project_view is restricted to service_role.
    if (!warnedMissingViewTrackingConfig) {
      warnedMissingViewTrackingConfig = true;
      console.warn(
        "[recordProjectViewAction] View tracking paused: server-only SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is missing."
      );
    }
    return { recorded: false, reason: "missing_config" };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("owner_id, is_draft, visibility")
      .eq("id", projectId)
      .maybeSingle();

    if (projectError) {
      console.error("[recordProjectViewAction] Project lookup failed", {
        projectId,
        code: projectError.code,
        message: projectError.message,
      });
      return { recorded: false, reason: "lookup_failed" };
    }

    if (
      !project ||
      project.is_draft ||
      (project.visibility !== "public" && project.visibility !== "unlisted")
    ) {
      return { recorded: false, reason: "not_eligible" };
    }

    // Skip owner self-views (auth.uid() is NULL inside the service_role RPC call)
    if (user && project.owner_id === user.id) {
      return { recorded: false, reason: "owner_self_view" };
    }

    const visitorIdentifier = user
      ? hashVisitorKey(`u:${user.id}`)
      : await resolveAnonymousVisitorIdentifier();

    const { createClient: createAdminClient } = await import(
      "@supabase/supabase-js"
    );
    const admin = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: rpcError } = await admin.rpc("increment_project_view", {
      p_project_id: projectId,
      p_visitor_identifier: visitorIdentifier,
      p_referrer: null,
    });

    if (rpcError) {
      console.error(
        "[recordProjectViewAction] increment_project_view RPC failed",
        {
          projectId,
          code: rpcError.code,
          message: rpcError.message,
          hint: rpcError.hint,
        }
      );
      return { recorded: false, reason: "rpc_failed" };
    }

    return { recorded: true };
  } catch (error) {
    console.error("[recordProjectViewAction] Unexpected error", {
      projectId,
      errorName: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return { recorded: false, reason: "unexpected_error" };
  }
}
