"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { deleteProjectAction, toggleArchiveProjectAction } from "@/lib/actions/projects";

export function ProjectRowActions({
  projectId,
  isArchived,
}: {
  projectId: string;
  isArchived: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function handleArchive() {
    setBusy(true);
    await toggleArchiveProjectAction(projectId, !isArchived);
    setBusy(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!window.confirm("Delete this project permanently? This cannot be undone.")) return;
    setBusy(true);
    await deleteProjectAction(projectId);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={handleArchive}
        title={isArchived ? "Restore from archive" : "Archive project"}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-secondary text-text-muted hover:text-text-main cursor-pointer"
      >
        {isArchived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={handleDelete}
        title="Delete project"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-secondary text-text-muted hover:border-error/40 hover:text-error cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
