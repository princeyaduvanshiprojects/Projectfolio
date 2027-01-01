"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, resolveSiteUrlFromHeaders } from "@/lib/supabase/env";
import { contributorInviteSchema } from "@/lib/validation";
import { sendEmail, type EmailProviderName } from "@/lib/email/mailer";
import { buildCollaboratorInvitationEmail } from "@/lib/email/invitation-email";
import type { ActionResult } from "./auth";

export type InviteEmailDeliveryState =
  | "sent"
  | "failed"
  | "not_configured"
  | "skipped_no_email";

export interface InviteActionResult extends ActionResult {
  savedToDatabase?: boolean;
  emailStatus?: InviteEmailDeliveryState;
  emailProvider?: EmailProviderName;
  emailError?: string;
  invitationUrl?: string;
  hasInAppNotification?: boolean;
}

export interface TokenResponseResult extends ActionResult {
  outcome?:
    | "ok"
    | "unauthorized"
    | "suspended"
    | "wrong_account"
    | "already_accepted"
    | "already_declined"
    | "expired"
    | "not_found";
  projectSlug?: string | null;
  projectTitle?: string | null;
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") return true;
  const msg = (error.message || "").toLowerCase();
  return (
    msg.includes("invitation_token") ||
    msg.includes("expires_at") ||
    msg.includes("email_delivery_status") ||
    msg.includes("email_sent_at")
  );
}

async function resolveUserEmailForInvite(
  supabase: Awaited<ReturnType<typeof createClient>>,
  projectId: string,
  userId: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("lookup_invitee_email_for_project", {
      p_project_id: projectId,
      p_user_id: userId,
    });
    if (!error && typeof data === "string" && data.includes("@")) {
      return data.trim().toLowerCase();
    }
  } catch {
    // RPC may not exist if migration 0007 has not been applied yet.
  }

  const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
  const admin = createAdminClientIfConfigured();
  if (admin) {
    try {
      const { data } = await admin.auth.admin.getUserById(userId);
      if (data?.user?.email) {
        return data.user.email.trim().toLowerCase();
      }
    } catch {
      // Ignore admin lookup failure
    }
  }

  return null;
}

async function resolveUserIdByEmailForInvite(
  supabase: Awaited<ReturnType<typeof createClient>>,
  projectId: string,
  email: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("lookup_invitee_by_project_and_email", {
      p_project_id: projectId,
      p_email: email,
    });
    if (!error && Array.isArray(data) && data[0]?.user_id) {
      return String(data[0].user_id);
    }
  } catch {
    // RPC may not exist if migration 0007 has not been applied yet.
  }

  const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
  const admin = createAdminClientIfConfigured();
  if (admin) {
    try {
      const normalized = email.trim().toLowerCase();
      for (let page = 1; page <= 5; page++) {
        const { data, error } = await admin.auth.admin.listUsers({
          page,
          perPage: 200,
        });
        if (error || !data?.users?.length) break;
        const matched = data.users.find(
          (u) => u.email?.trim().toLowerCase() === normalized
        );
        if (matched) return matched.id;
        if (data.users.length < 200) break;
      }
    } catch {
      // Ignore admin lookup failure
    }
  }

  return null;
}

export async function inviteContributorAction(
  rawInput: unknown
): Promise<InviteActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const rawIdentifier =
    typeof rawInput === "object" && rawInput !== null && "identifier" in rawInput
      ? String((rawInput as { identifier?: unknown }).identifier ?? "")
      : "";

  const parsed = contributorInviteSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const isInvalidEmail = rawIdentifier.includes("@") && Boolean(fieldErrors.identifier?.length);
    return {
      ok: false,
      error: isInvalidEmail
        ? "Invalid email."
        : "Please fill out all contributor invitation fields.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  const [{ data: project }, { data: inviterProfile }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, owner_id, title, slug")
      .eq("id", parsed.data.project_id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("full_name, username")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!project || project.owner_id !== user.id) {
    return { ok: false, error: "Only the project owner can invite contributors." };
  }

  const cleanedIdentifier = parsed.data.identifier.trim().replace(/^@/, "");
  const isEmail = cleanedIdentifier.includes("@");

  let targetUserId: string | null = null;
  const invitedEmail: string | null = isEmail ? cleanedIdentifier.toLowerCase() : null;

  if (isEmail) {
    if (user.email && user.email.trim().toLowerCase() === invitedEmail) {
      return { ok: false, error: "You are already the owner of this project." };
    }
    targetUserId = await resolveUserIdByEmailForInvite(
      supabase,
      project.id,
      invitedEmail!
    );
    if (targetUserId === user.id) {
      return { ok: false, error: "You are already the owner of this project." };
    }
  } else {
    const { data: foundProfile } = await supabase
      .from("profiles")
      .select("id, username")
      .eq("username", cleanedIdentifier.toLowerCase())
      .maybeSingle();

    if (!foundProfile) {
      return { ok: false, error: `No user found with username "@${cleanedIdentifier}".` };
    }
    if (foundProfile.id === user.id) {
      return { ok: false, error: "You are already the owner of this project." };
    }
    targetUserId = foundProfile.id;
  }

  // Prevent duplicate pending or already-accepted invitations across both email and user_id
  const { data: existingInvites } = await supabase
    .from("project_contributors")
    .select("id, user_id, invited_email, invitation_status")
    .eq("project_id", project.id)
    .in("invitation_status", ["pending", "accepted"]);

  const duplicate = (existingInvites || []).find((row) => {
    const sameUser = Boolean(targetUserId && row.user_id === targetUserId);
    const sameEmail = Boolean(
      invitedEmail &&
        row.invited_email &&
        row.invited_email.trim().toLowerCase() === invitedEmail
    );
    return sameUser || sameEmail;
  });

  if (duplicate) {
    return {
      ok: false,
      error:
        duplicate.invitation_status === "accepted"
          ? "This collaborator is already part of the project team."
          : "Invitation already exists.",
    };
  }

  const invitationToken = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  let supportsTokenColumns = true;
  let insertedInviteId: string | null = null;

  const fullInsert = await supabase
    .from("project_contributors")
    .insert({
      project_id: project.id,
      user_id: targetUserId,
      invited_email: invitedEmail,
      role: parsed.data.role,
      contribution_description: parsed.data.contribution_description,
      invitation_status: "pending",
      invited_by: user.id,
      invitation_token: invitationToken,
      expires_at: expiresAt,
      email_delivery_status: "skipped",
    })
    .select("id")
    .single();

  if (fullInsert.error && isMissingColumnError(fullInsert.error)) {
    supportsTokenColumns = false;
    const legacyInsert = await supabase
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

    if (legacyInsert.error) {
      if (legacyInsert.error.code === "23505") {
        return { ok: false, error: "Invitation already exists." };
      }
      return {
        ok: false,
        error: `Unable to send invitation: ${legacyInsert.error.message}`,
      };
    }
    insertedInviteId = legacyInsert.data?.id ?? null;
  } else if (fullInsert.error) {
    if (fullInsert.error.code === "23505") {
      return { ok: false, error: "Invitation already exists." };
    }
    return {
      ok: false,
      error: `Unable to send invitation: ${fullInsert.error.message}`,
    };
  } else {
    insertedInviteId = fullInsert.data?.id ?? null;
  }

  if (!insertedInviteId) {
    return {
      ok: false,
      error: "Unable to send invitation: database record was not created.",
    };
  }

  const actionUrl = supportsTokenColumns
    ? `/invitations/${invitationToken}`
    : "/dashboard/contributions";

  if (targetUserId) {
    await supabase.from("notifications").insert({
      recipient_id: targetUserId,
      actor_id: user.id,
      notification_type: "contributor_invite_received",
      entity_type: "project",
      entity_id: project.id,
      message: `invited you as ${parsed.data.role} on "${project.title}"`,
      action_url: actionUrl,
    });
  }

  // Attempt email delivery separately and report actual provider outcome
  const recipientEmail =
    invitedEmail ||
    (targetUserId
      ? await resolveUserEmailForInvite(supabase, project.id, targetUserId)
      : null);

  const headerStore = await headers();
  const siteUrl = resolveSiteUrlFromHeaders(headerStore);
  const inviteUrl = `${siteUrl}${actionUrl}`;

  let emailStatus: InviteEmailDeliveryState = "skipped_no_email";
  let emailProvider: EmailProviderName = "none";
  let emailError: string | undefined;

  if (recipientEmail) {
    const inviterName =
      inviterProfile?.full_name ||
      (inviterProfile?.username ? `@${inviterProfile.username}` : null) ||
      user.email ||
      "A ProjectFolio builder";

    const emailContent = buildCollaboratorInvitationEmail({
      inviterName,
      projectTitle: project.title,
      role: parsed.data.role,
      contributionDescription: parsed.data.contribution_description,
      inviteUrl,
      expiresAtIso: supportsTokenColumns ? expiresAt : null,
    });

    const mailRes = await sendEmail({
      to: recipientEmail,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
      replyTo: user.email || undefined,
    });

    emailProvider = mailRes.provider;
    if (mailRes.ok) {
      emailStatus = "sent";
    } else if (!mailRes.configured) {
      emailStatus = "not_configured";
      emailError = mailRes.error;
    } else {
      emailStatus = "failed";
      emailError = mailRes.error;
    }

    if (supportsTokenColumns) {
      await supabase
        .from("project_contributors")
        .update({
          email_delivery_status: emailStatus === "sent" ? "sent" : emailStatus === "not_configured" ? "not_configured" : "failed",
          email_sent_at: emailStatus === "sent" ? new Date().toISOString() : null,
        })
        .eq("id", insertedInviteId);
    }
  }

  revalidatePath(`/dashboard/projects/${project.id}/edit`);
  revalidatePath(`/projects/${project.slug}`);
  revalidatePath("/dashboard/contributions");

  return {
    ok: true,
    savedToDatabase: true,
    emailStatus,
    emailProvider,
    emailError,
    invitationUrl: supportsTokenColumns ? inviteUrl : undefined,
    hasInAppNotification: Boolean(targetUserId),
  };
}

export async function resendContributorInvitationEmailAction(
  invitationId: string
): Promise<InviteActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  let inviteQuery = await supabase
    .from("project_contributors")
    .select(
      "id, project_id, user_id, invited_email, role, contribution_description, invitation_status, invitation_token, expires_at, project:projects(id, owner_id, title, slug)"
    )
    .eq("id", invitationId)
    .maybeSingle();

  if (inviteQuery.error && isMissingColumnError(inviteQuery.error)) {
    inviteQuery = await supabase
      .from("project_contributors")
      .select(
        "id, project_id, user_id, invited_email, role, contribution_description, invitation_status, project:projects(id, owner_id, title, slug)"
      )
      .eq("id", invitationId)
      .maybeSingle() as typeof inviteQuery;
  }

  const invite = inviteQuery.data;

  const proj = invite?.project as unknown as {
    id: string;
    owner_id: string;
    title: string;
    slug: string;
  } | null;

  if (!invite || !proj || proj.owner_id !== user.id) {
    return { ok: false, error: "Only the project owner can resend this invitation." };
  }
  if (invite.invitation_status !== "pending") {
    return { ok: false, error: "Only pending invitations can be resent." };
  }
  if (invite.expires_at && new Date(invite.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: "This invitation has expired. Remove it and send a new one." };
  }

  const recipientEmail =
    invite.invited_email?.trim().toLowerCase() ||
    (invite.user_id
      ? await resolveUserEmailForInvite(supabase, proj.id, invite.user_id)
      : null);

  if (!recipientEmail) {
    return {
      ok: false,
      savedToDatabase: true,
      emailStatus: "skipped_no_email",
      error: "No email address is available for this collaborator.",
    };
  }

  const { data: inviterProfile } = await supabase
    .from("profiles")
    .select("full_name, username")
    .eq("id", user.id)
    .maybeSingle();

  const headerStore = await headers();
  const siteUrl = resolveSiteUrlFromHeaders(headerStore);
  const actionUrl = invite.invitation_token
    ? `/invitations/${invite.invitation_token}`
    : "/dashboard/contributions";
  const inviteUrl = `${siteUrl}${actionUrl}`;

  const inviterName =
    inviterProfile?.full_name ||
    (inviterProfile?.username ? `@${inviterProfile.username}` : null) ||
    user.email ||
    "A ProjectFolio builder";

  const emailContent = buildCollaboratorInvitationEmail({
    inviterName,
    projectTitle: proj.title,
    role: invite.role,
    contributionDescription: invite.contribution_description || "",
    inviteUrl,
    expiresAtIso: invite.expires_at ?? null,
  });

  const mailRes = await sendEmail({
    to: recipientEmail,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text,
    replyTo: user.email || undefined,
  });

  const nextStatus: InviteEmailDeliveryState = mailRes.ok
    ? "sent"
    : !mailRes.configured
    ? "not_configured"
    : "failed";

  if ("invitation_token" in invite) {
    await supabase
      .from("project_contributors")
      .update({
        email_delivery_status: nextStatus === "sent" ? "sent" : nextStatus === "not_configured" ? "not_configured" : "failed",
        email_sent_at: nextStatus === "sent" ? new Date().toISOString() : null,
      })
      .eq("id", invite.id);
  }

  revalidatePath(`/dashboard/projects/${proj.id}/edit`);

  return {
    ok: mailRes.ok,
    savedToDatabase: true,
    emailStatus: nextStatus,
    emailProvider: mailRes.provider,
    emailError: mailRes.error,
    invitationUrl: invite.invitation_token ? inviteUrl : undefined,
    error: mailRes.ok ? undefined : mailRes.error,
  };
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

  let inviteRes = await supabase
    .from("project_contributors")
    .select(
      "id, user_id, invited_email, invitation_status, expires_at, project_id, role, project:projects(owner_id, title, slug)"
    )
    .eq("id", invitationId)
    .maybeSingle();

  if (inviteRes.error && isMissingColumnError(inviteRes.error)) {
    inviteRes = await supabase
      .from("project_contributors")
      .select(
        "id, user_id, invited_email, invitation_status, project_id, role, project:projects(owner_id, title, slug)"
      )
      .eq("id", invitationId)
      .maybeSingle() as typeof inviteRes;
  }

  type InviteLookupRow = {
    id: string;
    user_id: string | null;
    invited_email: string | null;
    invitation_status: string;
    expires_at?: string | null;
    project_id: string;
    role: string;
    project: { owner_id: string; title: string; slug: string } | Array<{ owner_id: string; title: string; slug: string }> | null;
  };

  let invite = (inviteRes.data as InviteLookupRow | null) ?? null;
  let usedAdminFallback = false;

  if (!invite && user.email) {
    const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
    const admin = createAdminClientIfConfigured();
    if (admin) {
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("is_suspended")
        .eq("id", user.id)
        .maybeSingle();

      if (!profileRow?.is_suspended) {
        const adminRes = await admin
          .from("project_contributors")
          .select(
            "id, user_id, invited_email, invitation_status, project_id, role, project:projects(owner_id, title, slug)"
          )
          .eq("id", invitationId)
          .maybeSingle();
        if (
          adminRes.data &&
          !adminRes.data.user_id &&
          adminRes.data.invited_email &&
          adminRes.data.invited_email.trim().toLowerCase() === user.email.trim().toLowerCase()
        ) {
          invite = adminRes.data as unknown as InviteLookupRow;
          usedAdminFallback = true;
        }
      }
    }
  }

  if (!invite) {
    return { ok: false, error: "Invitation not found or you do not have permission to view it." };
  }

  const userEmail = user.email?.trim().toLowerCase() ?? null;
  const matchesUserId = Boolean(invite.user_id && invite.user_id === user.id);
  const matchesEmail = Boolean(
    !invite.user_id &&
      invite.invited_email &&
      userEmail &&
      invite.invited_email.trim().toLowerCase() === userEmail
  );

  if (!matchesUserId && !matchesEmail) {
    return { ok: false, error: "Only the invited collaborator can respond to this invitation." };
  }

  if (invite.invitation_status !== "pending") {
    return { ok: false, error: `Invitation has already been ${invite.invitation_status}.` };
  }

  if (invite.expires_at && new Date(invite.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: "This invitation has expired." };
  }

  const updatePayload = {
    user_id: user.id,
    invitation_status: decision,
    accepted_at: decision === "accepted" ? new Date().toISOString() : null,
  };

  let updateError: { message: string } | null = null;
  if (usedAdminFallback) {
    const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
    const admin = createAdminClientIfConfigured();
    if (!admin) return { ok: false, error: "Unable to verify invitation update." };
    const res = await admin
      .from("project_contributors")
      .update(updatePayload)
      .eq("id", invitationId);
    updateError = res.error;
  } else {
    const res = await supabase
      .from("project_contributors")
      .update(updatePayload)
      .eq("id", invitationId);
    updateError = res.error;
  }

  if (updateError) return { ok: false, error: updateError.message };

  const proj = invite.project as unknown as {
    owner_id: string;
    title: string;
    slug: string;
  } | null;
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

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/contributions");
  if (proj?.slug) revalidatePath(`/projects/${proj.slug}`);
  return { ok: true };
}

export async function respondToInvitationByTokenAction(
  token: string,
  decision: "accepted" | "declined"
): Promise<TokenResponseResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const trimmedToken = token.trim();
  if (!/^[a-f0-9]{32,128}$/i.test(trimmedToken)) {
    return { ok: false, outcome: "not_found", error: "Invalid invitation link." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, outcome: "unauthorized", error: "Please log in to respond to this invitation." };
  }

  let row: {
    outcome?: string;
    project_id?: string | null;
    project_slug?: string | null;
    project_title?: string | null;
    owner_id?: string | null;
    role?: string | null;
  } | null = null;

  const { data, error } = await supabase.rpc("respond_to_invitation_by_token", {
    p_token: trimmedToken,
    p_decision: decision,
  });

  if (error) {
    const isAmbiguousOwnerId =
      error.code === "42702" || /ambiguous/i.test(error.message || "");

    if (!isAmbiguousOwnerId) {
      return { ok: false, error: error.message };
    }

    // Safe server-side fallback for live databases still running the unpatched
    // respond_to_invitation_by_token function from migration 0007.
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("is_suspended")
      .eq("id", user.id)
      .maybeSingle();

    if (profileRow?.is_suspended) {
      return {
        ok: false,
        outcome: "suspended",
        error: "Your account is suspended and cannot accept invitations.",
      };
    }

    type FallbackInviteRow = {
      id: string;
      user_id: string | null;
      invited_email: string | null;
      invitation_status: string;
      expires_at: string | null;
      project_id: string;
      role: string;
      project:
        | { owner_id: string; title: string; slug: string }
        | Array<{ owner_id: string; title: string; slug: string }>
        | null;
    };

    let invite: FallbackInviteRow | null = null;
    let useAdminClient = false;

    const rlsLookup = await supabase
      .from("project_contributors")
      .select(
        "id, user_id, invited_email, invitation_status, expires_at, project_id, role, project:projects(owner_id, title, slug)"
      )
      .eq("invitation_token", trimmedToken)
      .maybeSingle();

    if (rlsLookup.data) {
      invite = rlsLookup.data as unknown as FallbackInviteRow;
    } else {
      const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
      const admin = createAdminClientIfConfigured();
      if (admin) {
        const adminLookup = await admin
          .from("project_contributors")
          .select(
            "id, user_id, invited_email, invitation_status, expires_at, project_id, role, project:projects(owner_id, title, slug)"
          )
          .eq("invitation_token", trimmedToken)
          .maybeSingle();
        if (adminLookup.data) {
          invite = adminLookup.data as unknown as FallbackInviteRow;
          useAdminClient = true;
        }
      }
    }

    if (!invite) {
      return {
        ok: false,
        outcome: "not_found",
        error: "This invitation link is invalid or was revoked.",
      };
    }

    const projRaw = Array.isArray(invite.project) ? invite.project[0] : invite.project;
    let projectMeta = projRaw || null;
    if (!projectMeta) {
      const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
      const admin = createAdminClientIfConfigured();
      if (admin) {
        const { data: pRow } = await admin
          .from("projects")
          .select("owner_id, title, slug")
          .eq("id", invite.project_id)
          .maybeSingle();
        if (pRow) projectMeta = pRow;
      }
    }

    const userEmail = user.email?.trim().toLowerCase() ?? null;
    const matchesUserId = Boolean(invite.user_id && invite.user_id === user.id);
    const matchesEmail = Boolean(
      !invite.user_id &&
        invite.invited_email &&
        userEmail &&
        invite.invited_email.trim().toLowerCase() === userEmail
    );

    if (!matchesUserId && !matchesEmail) {
      return {
        ok: false,
        outcome: "wrong_account",
        error:
          "This invitation was sent to a different account. Please sign in with the invited email address.",
        projectSlug: projectMeta?.slug ?? null,
        projectTitle: projectMeta?.title ?? null,
      };
    }

    if (invite.invitation_status !== "pending") {
      const alreadyOutcome =
        invite.invitation_status === "accepted" ? "already_accepted" : "already_declined";
      return {
        ok: false,
        outcome: alreadyOutcome,
        error:
          alreadyOutcome === "already_accepted"
            ? "This invitation has already been accepted."
            : "This invitation has already been declined.",
        projectSlug: projectMeta?.slug ?? null,
        projectTitle: projectMeta?.title ?? null,
      };
    }

    if (invite.expires_at && new Date(invite.expires_at).getTime() <= Date.now()) {
      return {
        ok: false,
        outcome: "expired",
        error: "This invitation has expired. Ask the project owner to send a fresh invite.",
        projectSlug: projectMeta?.slug ?? null,
        projectTitle: projectMeta?.title ?? null,
      };
    }

    const updatePayload = {
      user_id: invite.user_id ?? user.id,
      invitation_status: decision,
      accepted_at: decision === "accepted" ? new Date().toISOString() : null,
    };

    const writer = useAdminClient
      ? (await import("@/lib/supabase/admin")).createAdminClientIfConfigured() || supabase
      : supabase;

    const { data: updatedRow, error: updateError } = await writer
      .from("project_contributors")
      .update(updatePayload)
      .eq("id", invite.id)
      .eq("invitation_status", "pending")
      .select("id")
      .maybeSingle();

    if (updateError) {
      return { ok: false, error: updateError.message };
    }
    if (!updatedRow) {
      return {
        ok: false,
        outcome: "already_accepted",
        error: "This invitation has already been responded to.",
        projectSlug: projectMeta?.slug ?? null,
        projectTitle: projectMeta?.title ?? null,
      };
    }

    row = {
      outcome: "ok",
      project_id: invite.project_id,
      project_slug: projectMeta?.slug ?? null,
      project_title: projectMeta?.title ?? null,
      owner_id: projectMeta?.owner_id ?? null,
      role: invite.role,
    };
  } else {
    row = (Array.isArray(data) ? data[0] : data) ?? null;
  }

  const outcome = row?.outcome as TokenResponseResult["outcome"] | undefined;

  if (!row || !outcome) {
    return { ok: false, outcome: "not_found", error: "Invitation not found." };
  }

  if (outcome !== "ok") {
    const errorMap: Record<string, string> = {
      unauthorized: "Please log in to respond to this invitation.",
      suspended: "Your account is suspended and cannot accept invitations.",
      wrong_account:
        "This invitation was sent to a different account. Please sign in with the invited email address.",
      already_accepted: "This invitation has already been accepted.",
      already_declined: "This invitation has already been declined.",
      expired: "This invitation has expired. Ask the project owner to send a fresh invite.",
      not_found: "This invitation link is invalid or was revoked.",
    };
    return {
      ok: false,
      outcome,
      error: errorMap[outcome] || "Unable to respond to invitation.",
      projectSlug: row.project_slug ?? null,
      projectTitle: row.project_title ?? null,
    };
  }

  if (row.owner_id && row.project_id) {
    await supabase.from("notifications").insert({
      recipient_id: row.owner_id,
      actor_id: user.id,
      notification_type:
        decision === "accepted" ? "contributor_invite_accepted" : "contributor_invite_declined",
      entity_type: "project",
      entity_id: row.project_id,
      message: `${decision} your contributor invitation (${row.role}) for "${row.project_title}"`,
      action_url: row.project_slug ? `/projects/${row.project_slug}` : "/dashboard/projects",
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/contributions");
  revalidatePath(`/invitations/${trimmedToken}`);
  if (row.project_slug) {
    revalidatePath(`/projects/${row.project_slug}`);
  }
  if (row.project_id) {
    revalidatePath(`/dashboard/projects/${row.project_id}/edit`);
  }

  return {
    ok: true,
    outcome: "ok",
    projectSlug: row.project_slug ?? null,
    projectTitle: row.project_title ?? null,
  };
}

export async function removeContributorAction(
  invitationId: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase is not configured." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  const { error } = await supabase
    .from("project_contributors")
    .delete()
    .eq("id", invitationId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/contributions");
  revalidatePath("/dashboard/projects", "layout");
  return { ok: true };
}
