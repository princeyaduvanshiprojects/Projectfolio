"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toggleSuspendUserAction } from "@/lib/actions/admin";

export function UserSuspendButton({
  userId,
  isSuspended,
}: {
  userId: string;
  isSuspended: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function toggle() {
    setBusy(true);
    await toggleSuspendUserAction(userId, !isSuspended);
    setBusy(false);
    router.refresh();
  }

  return (
    <Button
      variant={isSuspended ? "secondary" : "danger"}
      size="sm"
      disabled={busy}
      onClick={toggle}
    >
      {isSuspended ? "Restore" : "Suspend"}
    </Button>
  );
}
