"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCircle2, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  removeContributorAction,
  respondToInvitationAction,
} from "@/lib/actions/contributors";
import { trackCollaborationInviteAccepted } from "@/lib/analytics/ga4";

export function InvitationActions({
  invitationId,
  status,
  isExpired = false,
}: {
  invitationId: string;
  status: "pending" | "accepted" | "declined";
  isExpired?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  async function respond(decision: "accepted" | "declined") {
    setError(null);
    setNotice(null);
    setBusy(true);
    const res = await respondToInvitationAction(invitationId, decision);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Unable to update invitation.");
      return;
    }
    if (decision === "accepted") {
      trackCollaborationInviteAccepted({ source: "dashboard" });
    }
    setNotice(
      decision === "accepted"
        ? "Invitation accepted successfully."
        : "Invitation declined."
    );
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Remove your contributor association from this project?")) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    const res = await removeContributorAction(invitationId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Unable to remove contributor.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {status === "pending" && !isExpired ? (
        <div className="flex items-center gap-2">
          <Button size="sm" disabled={busy} onClick={() => respond("accepted")}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Accept
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => respond("declined")}
          >
            <X className="h-4 w-4" />
            Decline
          </Button>
        </div>
      ) : (
        <Button variant="ghost" size="sm" disabled={busy} onClick={remove}>
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5 text-text-subtle" />
          )}
          Remove
        </Button>
      )}

      {error && (
        <p className="inline-flex items-center gap-1 text-xs text-error">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
      {notice && (
        <p className="inline-flex items-center gap-1 text-xs text-success">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {notice}
        </p>
      )}
    </div>
  );
}
