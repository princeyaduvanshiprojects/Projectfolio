"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  removeContributorAction,
  respondToInvitationAction,
} from "@/lib/actions/contributors";

export function InvitationActions({
  invitationId,
  status,
}: {
  invitationId: string;
  status: "pending" | "accepted" | "declined";
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function respond(decision: "accepted" | "declined") {
    setBusy(true);
    await respondToInvitationAction(invitationId, decision);
    setBusy(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Remove your contributor association from this project?")) return;
    setBusy(true);
    await removeContributorAction(invitationId);
    setBusy(false);
    router.refresh();
  }

  if (status === "pending") {
    return (
      <div className="flex items-center gap-2">
        <Button size="sm" disabled={busy} onClick={() => respond("accepted")}>
          <Check className="h-4 w-4" />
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
    );
  }

  return (
    <Button variant="ghost" size="sm" disabled={busy} onClick={remove}>
      <Trash2 className="h-3.5 w-3.5 text-text-subtle" />
      Remove
    </Button>
  );
}
