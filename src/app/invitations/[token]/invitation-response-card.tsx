"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  X,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { respondToInvitationByTokenAction } from "@/lib/actions/contributors";
import { createClient } from "@/lib/supabase/client";
import {
  trackCollaborationInviteAccepted,
  trackLogout,
} from "@/lib/analytics/ga4";

export function InvitationTokenResponse({
  token,
  projectSlug,
  projectTitle,
}: {
  token: string;
  projectSlug: string;
  projectTitle: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<"accepted" | "declined" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [completedDecision, setCompletedDecision] = React.useState<
    "accepted" | "declined" | null
  >(null);

  async function handleRespond(decision: "accepted" | "declined") {
    setError(null);
    setBusy(decision);
    try {
      const res = await respondToInvitationByTokenAction(token, decision);
      if (!res.ok) {
        setError(res.error || "Unable to respond to invitation.");
        return;
      }
      if (decision === "accepted") {
        trackCollaborationInviteAccepted({ source: "invite_link" });
      }
      setCompletedDecision(decision);
      router.refresh();
    } catch {
      setError("Network error while updating your invitation. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (completedDecision === "accepted") {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Invitation accepted successfully.</p>
            <p className="mt-0.5 text-xs opacity-90">
              You are now listed as a verified contributor on &ldquo;{projectTitle}&rdquo; and it will appear in My Contributions.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/projects/${projectSlug}`} className={buttonClasses("primary", "md")}>
            View Project
            <ExternalLink className="h-4 w-4" />
          </Link>
          <Link href="/dashboard/contributions" className={buttonClasses("outline", "md")}>
            Go to My Contributions
          </Link>
        </div>
      </div>
    );
  }

  if (completedDecision === "declined") {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-border-main bg-bg-secondary p-4 text-sm text-text-muted">
          You have declined this contributor invitation. Your name will not appear on the project.
        </div>
        <Link href="/dashboard/contributions" className={buttonClasses("outline", "sm")}>
          Go to My Contributions
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="md"
          disabled={busy !== null}
          onClick={() => handleRespond("accepted")}
        >
          {busy === "accepted" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          {busy === "accepted" ? "Accepting..." : "Accept Invitation"}
        </Button>
        <Button
          variant="outline"
          size="md"
          disabled={busy !== null}
          onClick={() => handleRespond("declined")}
        >
          {busy === "declined" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <X className="h-4 w-4" />
          )}
          {busy === "declined" ? "Declining..." : "Decline"}
        </Button>
      </div>
    </div>
  );
}

export function SwitchAccountButton({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function handleSwitch() {
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      trackLogout();
    } catch {
      // Proceed to login redirect regardless
    }
    router.push(`/login?next=${encodeURIComponent(nextPath)}`);
    router.refresh();
  }

  return (
    <Button variant="outline" size="sm" disabled={busy} onClick={handleSwitch}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
      Sign Out &amp; Switch Account
    </Button>
  );
}
