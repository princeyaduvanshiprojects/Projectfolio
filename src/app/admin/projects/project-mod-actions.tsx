"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  adminDeleteProjectAction,
  toggleFeatureProjectAction,
} from "@/lib/actions/admin";

export function ProjectModActions({
  projectId,
  isFeatured,
}: {
  projectId: string;
  isFeatured: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function toggleFeature() {
    setBusy(true);
    await toggleFeatureProjectAction(projectId, !isFeatured);
    setBusy(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Remove this project as an administrator?")) return;
    setBusy(true);
    await adminDeleteProjectAction(projectId);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="inline-flex items-center gap-2">
      <Button
        variant={isFeatured ? "secondary" : "outline"}
        size="sm"
        disabled={busy}
        onClick={toggleFeature}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {isFeatured ? "Unfeature" : "Feature"}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        disabled={busy}
        onClick={remove}
        aria-label="Remove project"
      >
        <Trash2 className="h-4 w-4 text-text-subtle hover:text-error" />
      </Button>
    </div>
  );
}
