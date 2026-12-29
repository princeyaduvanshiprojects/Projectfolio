"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { commentSchema, reportSchema, reviewSchema } from "@/lib/validation";
import type { ActionResult } from "./auth";

export async function submitReviewAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const parsed = reviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Please complete all ratings and provide at least 15 characters of feedback." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to submit a review." };

  const { data: project } = await supabase
    .from("projects")
    .select("id, owner_id, title, slug")
    .eq("id", parsed.data.project_id)
    .maybeSingle();

  if (!project) return { ok: false, error: "Project not found." };
  if (project.owner_id === user.id) {
    return { ok: false, error: "Project owners cannot review their own projects." };
  }

  const avg = Math.max(
    1,
    Math.min(
      5,
      Math.round(
        parsed.data.ratings.reduce((acc, r) => acc + r.rating, 0) / parsed.data.ratings.length
      )
    )
  );

  // Upsert one review per user per project per review_type
  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("project_id", project.id)
    .eq("reviewer_id", user.id)
    .eq("review_type", parsed.data.review_type)
    .maybeSingle();

  let reviewId = existing?.id;

  if (reviewId) {
    const { error } = await supabase
      .from("reviews")
      .update({
        overall_rating: avg,
        feedback: parsed.data.feedback,
      })
      .eq("id", reviewId);
    if (error) return { ok: false, error: error.message };
    await supabase.from("review_ratings").delete().eq("review_id", reviewId);
  } else {
    const { data: created, error } = await supabase
      .from("reviews")
      .insert({
        project_id: project.id,
        reviewer_id: user.id,
        review_type: parsed.data.review_type,
        overall_rating: avg,
        feedback: parsed.data.feedback,
      })
      .select("id")
      .single();
    if (error || !created) return { ok: false, error: error?.message || "Failed to save review." };
    reviewId = created.id;

    await supabase.from("notifications").insert({
      recipient_id: project.owner_id,
      actor_id: user.id,
      notification_type: "new_review",
      entity_type: "project",
      entity_id: project.id,
      message: `left a ${parsed.data.review_type} review on "${project.title}"`,
      action_url: `/projects/${project.slug}#reviews`,
    });
  }

  await supabase.from("review_ratings").insert(
    parsed.data.ratings.map((r) => ({
      review_id: reviewId,
      criterion: r.criterion,
      rating: r.rating,
    }))
  );

  revalidatePath(`/projects/${project.slug}`);
  return { ok: true };
}

export async function deleteReviewAction(
  reviewId: string,
  projectSlug: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/projects/${projectSlug}`);
  return { ok: true };
}

export async function addCommentAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const parsed = commentSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Comment must be between 2 and 2000 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to comment." };

  const { data: project } = await supabase
    .from("projects")
    .select("id, owner_id, title, slug")
    .eq("id", parsed.data.project_id)
    .maybeSingle();
  if (!project) return { ok: false, error: "Project not found." };

  const { error } = await supabase.from("comments").insert({
    project_id: project.id,
    user_id: user.id,
    parent_id: parsed.data.parent_id || null,
    content: parsed.data.content,
  });
  if (error) return { ok: false, error: error.message };

  if (parsed.data.parent_id) {
    const { data: parent } = await supabase
      .from("comments")
      .select("user_id")
      .eq("id", parsed.data.parent_id)
      .maybeSingle();
    if (parent && parent.user_id !== user.id) {
      await supabase.from("notifications").insert({
        recipient_id: parent.user_id,
        actor_id: user.id,
        notification_type: "new_reply",
        entity_type: "project",
        entity_id: project.id,
        message: `replied to your comment on "${project.title}"`,
        action_url: `/projects/${project.slug}#comments`,
      });
    }
  } else if (project.owner_id !== user.id) {
    await supabase.from("notifications").insert({
      recipient_id: project.owner_id,
      actor_id: user.id,
      notification_type: "new_comment",
      entity_type: "project",
      entity_id: project.id,
      message: `commented on "${project.title}"`,
      action_url: `/projects/${project.slug}#comments`,
    });
  }

  revalidatePath(`/projects/${project.slug}`);
  return { ok: true };
}

export async function updateCommentAction(
  commentId: string,
  content: string,
  projectSlug: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  if (!content.trim() || content.trim().length < 2) {
    return { ok: false, error: "Comment cannot be empty." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .update({ content: content.trim() })
    .eq("id", commentId);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/projects/${projectSlug}`);
  return { ok: true };
}

export async function deleteCommentAction(
  commentId: string,
  projectSlug: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const { error } = await supabase.from("comments").delete().eq("id", commentId);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/projects/${projectSlug}`);
  return { ok: true };
}

export async function toggleFollowAction(
  targetUserId: string,
  username: string
): Promise<ActionResult<{ following: boolean }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to follow creators." };
  if (user.id === targetUserId) return { ok: false, error: "You cannot follow yourself." };

  const { data: existing } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_id", user.id)
    .eq("following_id", targetUserId)
    .maybeSingle();

  if (existing) {
    await supabase.from("follows").delete().eq("id", existing.id);
    revalidatePath(`/u/${username}`);
    return { ok: true, data: { following: false } };
  }

  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: user.id, following_id: targetUserId });
  if (error) return { ok: false, error: error.message };

  await supabase.from("notifications").insert({
    recipient_id: targetUserId,
    actor_id: user.id,
    notification_type: "new_follower",
    entity_type: "profile",
    entity_id: user.id,
    message: "started following your projects",
    action_url: `/u/${username}`,
  });

  revalidatePath(`/u/${username}`);
  return { ok: true, data: { following: true } };
}

export async function submitReportAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const parsed = reportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Select a valid reason for your report." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to report content." };

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.target_type,
    target_id: parsed.data.target_id,
    reason: parsed.data.reason,
    description: parsed.data.description || null,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
