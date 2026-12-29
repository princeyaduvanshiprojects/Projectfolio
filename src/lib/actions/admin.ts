"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { categorySchema, technologySchema } from "@/lib/validation";
import type { ActionResult } from "./auth";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" as const, supabase: null, adminId: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin" || profile.is_suspended) {
    return { error: "Administrator access required." as const, supabase: null, adminId: null };
  }
  return { error: null, supabase, adminId: user.id };
}

async function logAdminAction(
  supabase: Awaited<ReturnType<typeof createClient>>,
  adminId: string,
  action: string,
  target_type: string,
  target_id: string | null,
  details?: Record<string, unknown>
) {
  await supabase.from("audit_logs").insert({
    admin_id: adminId,
    action,
    target_type,
    target_id,
    details: details ?? null,
  });
}

export async function toggleSuspendUserAction(
  targetUserId: string,
  suspend: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const { error } = await supabase
    .from("profiles")
    .update({ is_suspended: suspend })
    .eq("id", targetUserId);
  if (error) return { ok: false, error: error.message };

  await logAdminAction(
    supabase,
    adminId,
    suspend ? "suspend_user" : "restore_user",
    "profile",
    targetUserId
  );

  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function toggleFeatureProjectAction(
  projectId: string,
  featured: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const { data: project, error } = await supabase
    .from("projects")
    .update({ is_featured: featured })
    .eq("id", projectId)
    .select("owner_id, title, slug")
    .single();
  if (error) return { ok: false, error: error.message };

  if (featured && project) {
    await supabase.from("notifications").insert({
      recipient_id: project.owner_id,
      actor_id: adminId,
      notification_type: "project_featured",
      entity_type: "project",
      entity_id: projectId,
      message: `featured your project "${project.title}" on ProjectFolio!`,
      action_url: `/projects/${project.slug}`,
    });
  }

  await logAdminAction(
    supabase,
    adminId,
    featured ? "feature_project" : "unfeature_project",
    "project",
    projectId
  );

  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function adminDeleteProjectAction(projectId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const { error } = await supabase.from("projects").delete().eq("id", projectId);
  if (error) return { ok: false, error: error.message };

  await logAdminAction(supabase, adminId, "remove_project", "project", projectId);
  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function resolveReportAction(
  reportId: string,
  status: "reviewing" | "resolved" | "dismissed",
  resolution_note?: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const { error } = await supabase
    .from("reports")
    .update({
      status,
      moderator_id: adminId,
      resolution_note: resolution_note || null,
      resolved_at: status === "resolved" || status === "dismissed" ? new Date().toISOString() : null,
    })
    .eq("id", reportId);
  if (error) return { ok: false, error: error.message };

  await logAdminAction(supabase, adminId, `report_${status}`, "report", reportId, {
    resolution_note,
  });

  revalidatePath("/admin/reports");
  revalidatePath("/admin");
  return { ok: true };
}

export async function createCategoryAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const parsed = categorySchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "Enter a valid category name and slug." };

  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description || null,
    is_active: parsed.data.is_active,
  });
  if (error) return { ok: false, error: error.message };

  await logAdminAction(supabase, adminId, "create_category", "category", null, {
    slug: parsed.data.slug,
  });
  revalidatePath("/admin/categories");
  revalidatePath("/categories");
  return { ok: true };
}

export async function toggleCategoryActiveAction(
  categoryId: string,
  is_active: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const { error } = await supabase
    .from("categories")
    .update({ is_active })
    .eq("id", categoryId);
  if (error) return { ok: false, error: error.message };
  await logAdminAction(
    supabase,
    adminId,
    is_active ? "enable_category" : "disable_category",
    "category",
    categoryId
  );
  revalidatePath("/admin/categories");
  revalidatePath("/categories");
  return { ok: true };
}

export async function createTechnologyAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const { error: authErr, supabase, adminId } = await requireAdmin();
  if (authErr || !supabase || !adminId) return { ok: false, error: authErr || "Forbidden" };

  const parsed = technologySchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "Enter a valid technology name and slug." };

  const { error } = await supabase.from("technologies").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    category: parsed.data.category || "Other",
  });
  if (error) return { ok: false, error: error.message };
  await logAdminAction(supabase, adminId, "create_technology", "technology", null, {
    slug: parsed.data.slug,
  });
  revalidatePath("/admin/technologies");
  return { ok: true };
}
