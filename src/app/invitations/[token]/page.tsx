import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { formatDate } from "@/lib/utils";
import {
  InvitationTokenResponse,
  SwitchAccountButton,
} from "./invitation-response-card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Collaborator Invitation",
};

interface InvitationPreviewRow {
  id: string;
  project_id: string;
  role: string;
  contribution_description: string | null;
  invitation_status: "pending" | "accepted" | "declined";
  invited_at: string;
  expires_at: string | null;
  is_expired: boolean;
  masked_email: string | null;
  project_title: string;
  project_slug: string;
  project_tagline: string | null;
  inviter_name: string | null;
  inviter_username: string | null;
  is_recipient: boolean;
  is_wrong_account: boolean;
}

export default async function InvitationTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const trimmedToken = token.trim();
  const tokenValidFormat = /^[a-f0-9]{32,128}$/i.test(trimmedToken);

  const { userId, email } = await getCurrentUserAndProfile();

  let preview: InvitationPreviewRow | null = null;
  let lookupError = false;

  if (tokenValidFormat && isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.rpc("get_invitation_preview_by_token", {
        p_token: trimmedToken,
      });
      if (error) {
        lookupError = true;
      } else {
        const row = Array.isArray(data) ? data[0] : data;
        if (row && row.id) {
          preview = row as InvitationPreviewRow;
        }
      }
    } catch {
      lookupError = true;
    }
  }

  const nextPath = `/invitations/${trimmedToken}`;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-14 sm:px-6">
        {!tokenValidFormat || (!preview && !lookupError) ? (
          <div className="w-full rounded-2xl border border-border-main bg-bg-card p-8 text-center space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-error/10 text-error">
              <XCircle className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-text-main">Invitation not found</h1>
            <p className="text-sm text-text-muted">
              This collaborator invitation link is invalid, expired, or was revoked by the project owner.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/dashboard/contributions" className={buttonClasses("primary", "sm")}>
                Check My Contributions
              </Link>
              <Link href="/explore" className={buttonClasses("outline", "sm")}>
                Explore Projects
              </Link>
            </div>
          </div>
        ) : lookupError || !preview ? (
          <div className="w-full rounded-2xl border border-border-main bg-bg-card p-8 text-center space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10 text-warning">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-text-main">Unable to load invitation</h1>
            <p className="text-sm text-text-muted">
              Ensure the latest invitation database migration has been applied or sign in to view pending invites in your dashboard.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href={userId ? "/dashboard/contributions" : `/login?next=${encodeURIComponent(nextPath)}`}
                className={buttonClasses("primary", "sm")}
              >
                {userId ? "Go to My Contributions" : "Log In"}
              </Link>
            </div>
          </div>
        ) : (
          <div className="w-full rounded-2xl border border-border-main bg-bg-card p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-sky">
                  <Users className="h-3.5 w-3.5" />
                  Collaborator Invitation
                </span>
                <h1 className="text-2xl font-bold tracking-tight text-text-main">
                  {preview.project_title}
                </h1>
                {preview.project_tagline && (
                  <p className="text-sm text-text-muted">{preview.project_tagline}</p>
                )}
              </div>
              <Badge
                variant={
                  preview.invitation_status === "accepted"
                    ? "success"
                    : preview.invitation_status === "declined"
                    ? "error"
                    : preview.is_expired
                    ? "error"
                    : "warning"
                }
                className="capitalize shrink-0"
              >
                {preview.is_expired && preview.invitation_status === "pending"
                  ? "Expired"
                  : preview.invitation_status}
              </Badge>
            </div>

            <div className="rounded-xl border border-border-subtle bg-bg-secondary/60 p-4 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-text-muted">Invited by:</span>
                <span className="font-medium text-text-main">
                  {preview.inviter_name ||
                    (preview.inviter_username ? `@${preview.inviter_username}` : "Project Owner")}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-text-muted">Assigned role:</span>
                <Badge variant="sky">{preview.role}</Badge>
              </div>
              {preview.contribution_description && (
                <div>
                  <p className="text-xs font-medium text-text-muted mb-1">Contribution description</p>
                  <p className="text-text-main">{preview.contribution_description}</p>
                </div>
              )}
              <p className="text-xs text-text-subtle pt-1">
                Invited {formatDate(preview.invited_at)}
                {preview.expires_at ? ` · Expires ${formatDate(preview.expires_at)}` : ""}
                {preview.masked_email ? ` · For ${preview.masked_email}` : ""}
              </p>
            </div>

            {preview.invitation_status === "accepted" ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>This invitation has already been accepted.</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={`/projects/${preview.project_slug}`}
                    className={buttonClasses("primary", "sm")}
                  >
                    View Project
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard/contributions"
                    className={buttonClasses("outline", "sm")}
                  >
                    My Contributions
                  </Link>
                </div>
              </div>
            ) : preview.invitation_status === "declined" ? (
              <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4 text-sm text-text-muted">
                This invitation was declined. Contact the project owner if you need a new invitation.
              </div>
            ) : preview.is_expired ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-error">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  This invitation expired on {formatDate(preview.expires_at)}. Ask the project owner to send a fresh invitation.
                </span>
              </div>
            ) : !userId ? (
              <div className="space-y-4">
                <p className="text-sm text-text-muted">
                  Sign in or create an account{preview.masked_email ? ` using ${preview.masked_email}` : ""} to review and accept this collaboration invite.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={`/login?next=${encodeURIComponent(nextPath)}`}
                    className={buttonClasses("primary", "md")}
                  >
                    Log In to Accept
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/signup?next=${encodeURIComponent(nextPath)}`}
                    className={buttonClasses("outline", "md")}
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            ) : preview.is_wrong_account || !preview.is_recipient ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold">Signed in with a different account</p>
                    <p className="mt-1 text-xs">
                      You are signed in as <strong>{email || "another user"}</strong>, but this invitation belongs to{" "}
                      <strong>{preview.masked_email || "the invited collaborator"}</strong>. Switch accounts to accept it.
                    </p>
                  </div>
                </div>
                <SwitchAccountButton nextPath={nextPath} />
              </div>
            ) : (
              <InvitationTokenResponse
                token={trimmedToken}
                projectSlug={preview.project_slug}
                projectTitle={preview.project_title}
              />
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
