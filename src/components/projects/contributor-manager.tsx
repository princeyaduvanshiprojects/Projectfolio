"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { CONTRIBUTOR_ROLES } from "@/lib/constants";
import {
  inviteContributorAction,
  removeContributorAction,
  resendContributorInvitationEmailAction,
} from "@/lib/actions/contributors";
import { trackCollaborationInviteSent } from "@/lib/analytics/ga4";
import type { ProjectContributor } from "@/lib/types";

interface ContributorManagerProps {
  projectId: string;
  contributors: ProjectContributor[];
}

export function ContributorManager({
  projectId,
  contributors,
}: ContributorManagerProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = React.useState("");
  const [role, setRole] = React.useState<string>(CONTRIBUTOR_ROLES[1]);
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resendingId, setResendingId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [warning, setWarning] = React.useState<{
    message: string;
    inviteUrl?: string;
  } | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setWarning(null);
    setSuccess(null);

    const cleaned = identifier.trim().replace(/^@/, "");
    if (cleaned.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError("Invalid email.");
      return;
    }

    setLoading(true);
    const res = await inviteContributorAction({
      project_id: projectId,
      identifier,
      role,
      contribution_description: description,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Unable to send invitation.");
      return;
    }

    trackCollaborationInviteSent({
      role,
      deliveryStatus: res.emailStatus || "saved",
    });

    setIdentifier("");
    setDescription("");

    if (res.emailStatus === "sent") {
      setSuccess(
        "Invitation sent successfully. Public attribution activates once accepted."
      );
    } else if (res.emailStatus === "not_configured") {
      const detail = res.emailError || "Set RESEND_API_KEY and EMAIL_FROM on the server.";
      setWarning({
        message: res.hasInAppNotification
          ? `Invitation saved and sent in-app, but invitation email delivery failed: ${detail}`
          : `Invitation saved in database, but invitation email delivery failed: ${detail} Share the invite link below with your collaborator.`,
        inviteUrl: res.invitationUrl,
      });
    } else if (res.emailStatus === "failed") {
      setWarning({
        message: `Invitation saved, but invitation email delivery failed${res.emailError ? ` (${res.emailError})` : ""}.`,
        inviteUrl: res.invitationUrl,
      });
    } else if (res.hasInAppNotification) {
      setSuccess(
        "Invitation saved and sent via in-app notification. Public attribution activates once accepted."
      );
    } else {
      setWarning({
        message:
          "Invitation saved in database, but no collaborator email address was available to deliver an email.",
        inviteUrl: res.invitationUrl,
      });
    }

    router.refresh();
  }

  async function handleResendEmail(id: string) {
    setError(null);
    setWarning(null);
    setSuccess(null);
    setResendingId(id);
    const res = await resendContributorInvitationEmailAction(id);
    setResendingId(null);

    if (res.ok && res.emailStatus === "sent") {
      setSuccess("Invitation email sent successfully.");
      router.refresh();
      return;
    }

    setWarning({
      message: `Invitation email delivery failed${res.emailError ? `: ${res.emailError}` : "."}`,
      inviteUrl: res.invitationUrl,
    });
    router.refresh();
  }

  async function handleCopyLink(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      setError("Could not copy invitation link to clipboard.");
    }
  }

  async function handleRemove(id: string) {
    setError(null);
    setWarning(null);
    const res = await removeContributorAction(id);
    if (!res.ok) {
      setError(res.error || "Could not remove contributor.");
      return;
    }
    router.refresh();
  }

  return (
    <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-6">
      <div>
        <h2 className="text-base font-semibold text-text-main">Contributor Recognition</h2>
        <p className="text-xs text-text-muted mt-0.5">
          Invite teammates by username or email. Pending invitations stay private and only appear publicly after the contributor accepts.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {warning && (
        <div
          role="status"
          className="space-y-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{warning.message}</span>
          </div>
          {warning.inviteUrl && (
            <div className="flex flex-wrap items-center gap-2 pl-6">
              <code className="max-w-full truncate rounded bg-bg-secondary px-2 py-1 text-xs text-text-main">
                {warning.inviteUrl}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopyLink("banner", warning.inviteUrl!)}
              >
                {copiedId === "banner" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedId === "banner" ? "Copied" : "Copy Link"}
              </Button>
            </div>
          )}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleInvite} className="space-y-4 rounded-xl border border-border-subtle bg-bg-secondary/50 p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="contrib-id">Collaborator username or email</Label>
            <Input
              id="contrib-id"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="@aarav-dev or email@example.com"
            />
          </div>
          <div>
            <Label htmlFor="contrib-role">Contributor role</Label>
            <Select
              id="contrib-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {CONTRIBUTOR_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="contrib-desc">Contribution description</Label>
          <Textarea
            id="contrib-desc"
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Designed the PCB layout and wrote ESP32 MQTT firmware."
          />
        </div>
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {loading ? "Sending invitation..." : "Send Invitation"}
        </Button>
      </form>

      {contributors.length > 0 && (
        <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
          {contributors.map((c) => {
            const origin =
              typeof window !== "undefined" ? window.location.origin : "";
            const rowInviteUrl =
              c.invitation_token && origin
                ? `${origin}/invitations/${c.invitation_token}`
                : null;

            return (
              <div
                key={c.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    src={c.profile?.avatar_url}
                    name={c.profile?.full_name || c.invited_email}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-text-main">
                        {c.profile
                          ? `${c.profile.full_name} (@${c.profile.username})`
                          : c.invited_email}
                      </p>
                      <Badge variant="sky">{c.role}</Badge>
                      <Badge
                        variant={
                          c.invitation_status === "accepted"
                            ? "success"
                            : c.invitation_status === "declined"
                            ? "error"
                            : "warning"
                        }
                      >
                        {c.invitation_status}
                      </Badge>
                      {c.invitation_status === "pending" && c.email_delivery_status && (
                        <Badge
                          variant={
                            c.email_delivery_status === "sent"
                              ? "success"
                              : c.email_delivery_status === "failed" ||
                                c.email_delivery_status === "not_configured"
                              ? "error"
                              : "default"
                          }
                        >
                          <Mail className="h-3 w-3" />
                          {c.email_delivery_status === "sent"
                            ? "Email sent"
                            : "Email not sent"}
                        </Badge>
                      )}
                    </div>
                    {c.contribution_description && (
                      <p className="mt-0.5 text-xs text-text-muted truncate">
                        {c.contribution_description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 self-end sm:self-center">
                  {c.invitation_status === "pending" && rowInviteUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyLink(c.id, rowInviteUrl)}
                      title="Copy invitation link"
                    >
                      {copiedId === c.id ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === c.id ? "Copied" : "Copy Link"}
                    </Button>
                  )}
                  {c.invitation_status === "pending" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={resendingId === c.id}
                      onClick={() => handleResendEmail(c.id)}
                      title="Resend invitation email"
                    >
                      {resendingId === c.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Resend
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove contributor"
                    onClick={() => handleRemove(c.id)}
                  >
                    <Trash2 className="h-4 w-4 text-text-subtle hover:text-error" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
