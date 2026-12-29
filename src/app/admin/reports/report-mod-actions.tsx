"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { resolveReportAction } from "@/lib/actions/admin";

export function ReportModActions({
  reportId,
  status,
}: {
  reportId: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function decide(next: "resolved" | "dismissed") {
    setBusy(true);
    await resolveReportAction(reportId, next);
    setBusy(false);
    router.refresh();
  }

  if (status === "resolved" || status === "dismissed") {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" disabled={busy} onClick={() => decide("resolved")}>
        Resolve
      </Button>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => decide("dismissed")}>
        Dismiss
      </Button>
    </div>
  );
}
