"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label, Select, Textarea } from "@/components/ui/input";
import { REPORT_REASONS } from "@/lib/constants";
import { submitReportAction } from "@/lib/actions/community";

interface ReportDialogProps {
  targetType: "project" | "profile" | "review" | "comment";
  targetId: string;
  isAuthenticated: boolean;
  triggerLabel?: string;
  compact?: boolean;
}

export function ReportDialog({
  targetType,
  targetId,
  isAuthenticated,
  triggerLabel = "Report",
  compact = false,
}: ReportDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState<string>(REPORT_REASONS[0]);
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await submitReportAction({
      target_type: targetType,
      target_id: targetId,
      reason,
      description,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Could not submit report.");
      return;
    }
    setDone(true);
    setTimeout(() => {
      setOpen(false);
      setDone(false);
      setDescription("");
    }, 1200);
  }

  if (!isAuthenticated) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? "inline-flex items-center gap-1 text-xs text-text-subtle hover:text-error cursor-pointer"
            : "inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-main bg-bg-secondary px-3 text-xs font-medium text-text-muted hover:border-error/40 hover:text-error cursor-pointer"
        }
      >
        <Flag className="h-3.5 w-3.5" />
        {triggerLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${targetType}`}
        >
          <div className="w-full max-w-md rounded-2xl border border-border-main bg-bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-text-main capitalize">
                Report {targetType}
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setOpen(false)}
                className="text-text-muted hover:text-text-main cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {done ? (
              <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>Report submitted for moderation review.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <div>
                  <Label htmlFor="report-reason">Reason</Label>
                  <Select
                    id="report-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="report-desc">Additional context (optional)</Label>
                  <Textarea
                    id="report-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Help moderators understand the issue..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="danger" size="sm" type="submit" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Report"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
