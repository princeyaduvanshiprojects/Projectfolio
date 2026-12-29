"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { contributorInviteSchema } from "@/lib/validation";
import type { ActionResult } from "./auth";

export async function inviteContributorAction(
  rawInput: unknown
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const parsed = contributorInviteSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fill out all contributor invitation fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  const { data: project } = await supabase
    .from("projects")
    .select("id, owner_id, title, slug")
    .eq("id", parsed.data.project_id)
    .maybeSingle();

  if (!project || project.owner_id !== user.id) {
    return { ok: false, error: "Only the project owner can invite contributors." };
  }

  const identifier = parsed.data.identifier.trim().replace(/^@/, "");
  const isEmail = identifier.includes("@");

  let targetUserId: string | null = null;
  const invitedEmail: string | null = isEmail ? identifier.toLowerCase() : null;

  if (!isEmail) {
    const { data: foundProfile } = await supabase
      .from("profiles")
      .select("id, username")
      .eq("username", identifier.toLowerCase())
      .maybeSingle();

    if (!foundProfile) {
      return { ok: false, error: `No student found with username "@${identifier}".` };
    }
    if (foundProfile.id === user.id) {
      return { ok: false, error: "You are already the owner of this project." };
    }
    targetUserId = foundProfile.id;
  }

  const { data: invite, error } = await supabase
    .from("project_contributors")
    .insert({
      project_id: project.id,
      user_id: targetUserId,
      invited_email: invitedEmail,
      role: parsed.data.role,
      contribution_description: parsed.data.contribution_description,
      invitation_status: "pending",
      invited_by: user.id,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "An active or pending invitation already exists for this student." };
    }
    return { ok: false, error: error.message };
  }

  if (targetUserId && invite) {
    await supabase.from("notifications").insert({
      recipient_id: targetUserId,
      actor_id: user.id,
      notification_type: "contributor_invite_received",
      entity_type: "project",
      entity_id: project.id,
      message: `invited you as ${parsed.data.role} on "${project.title}"`,
      action_url: "/dashboard/contributions",
    });
  }

  revalidatePath(`/dashboard/projects/${project.id}/edit`);
  revalidatePath(`/projects/${project.slug}`);
  return { ok: true };
}

export async function respondToInvitationAction(
  invitationId: string,
  decision: "accepted" | "declined"
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  const { data: invite } = await supabase
    .from("project_contributors")
    .select("id, user_id, project_id, role, project:projects(owner_id, title, slug)")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invite || invite.user_id !== user.id) {
    return { ok: false, error: "Only the invited student can respond to this invitation." };
  }

  const { error } = await supabase
    .from("project_contributors")
    .update({
      invitation_status: decision,
      accepted_at: decision === "accepted" ? new Date().toISOString() : null,
    })
    .eq("id", invitationId);

  if (error) return { ok: false, error: error.message };

  const proj = invite.project as unknown as { owner_id: string; title: string; slug: string } | null;
  if (proj?.owner_id) {
    await supabase.from("notifications").insert({
      recipient_id: proj.owner_id,
      actor_id: user.id,
      notification_type:
        decision === "accepted" ? "contributor_invite_accepted" : "contributor_invite_declined",
      entity_type: "project",
      entity_id: invite.project_id,
      message: `${decision} your contributor invitation (${invite.role}) for "${proj.title}"`,
      action_url: `/projects/${proj.slug}`,
    });
  }

  revalidatePath("/dashboard/contributions");
  if (proj?.slug) revalidatePath(`/projects/${proj.slug}`);
  return { ok: true };
}

export async function removeContributorAction(
  invitationId: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("project_contributors")
    .delete()
    .eq("id", invitationId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/contributions");
  revalidatePath("/dashboard/projects", "layout");
  return { ok: true };
}
