import { Flag } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { formatDate } from "@/lib/utils";
import { ReportModActions } from "./report-mod-actions";
import type { ReportItem } from "@/lib/types";

export const metadata = { title: "Admin — Reports" };

export default async function AdminReportsPage() {
  let reports: ReportItem[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("reports")
      .select("*, reporter:profiles!reports_reporter_id_fkey(id, username, full_name)")
      .order("created_at", { ascending: false })
      .limit(100);
    reports = (data || []) as unknown as ReportItem[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Moderation Reports</h1>
        <p className="mt-1 text-sm text-text-muted">Review flagged projects, profiles, reviews, and comments.</p>
      </div>
      {reports.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="Moderation queue is clear"
          description="No reports have been submitted by the community."
        />
      ) : (
        <div className="divide-y divide-border-subtle rounded-xl border border-border-main bg-bg-card">
          {reports.map((r) => (
            <div key={r.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="capitalize">{r.target_type}</Badge>
                  <Badge
                    variant={
                      r.status === "pending"
                        ? "warning"
                        : r.status === "resolved"
                        ? "success"
                        : "default"
                    }
                    className="capitalize"
                  >
                    {r.status}
                  </Badge>
                  <span className="text-sm font-semibold text-text-main">{r.reason}</span>
                </div>
                {r.description && <p className="text-sm text-text-muted">{r.description}</p>}
                <p className="text-xs text-text-subtle">
                  Reported by @{r.reporter?.username || "student"} · {formatDate(r.created_at)}
                </p>
              </div>
              <ReportModActions reportId={r.id} status={r.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
