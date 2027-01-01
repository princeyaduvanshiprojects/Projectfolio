import Link from "next/link";
import { Users } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { formatDate } from "@/lib/utils";
import { InvitationActions } from "./invitation-actions";
import type { ProjectContributor } from "@/lib/types";

export const metadata = {
  title: "My Contributions",
};

export default async function ContributionsPage() {
  const { userId, email, supabaseConfigured } = await getCurrentUserAndProfile();
  let items: ProjectContributor[] = [];

  if (supabaseConfigured && userId) {
    const supabase = await createClient();
    const selectClause =
      "*, project:projects(id, slug, title, tagline, cover_image_url, status, project_type)";

    const normalizedEmail = email?.trim().toLowerCase() || null;
    const { createAdminClientIfConfigured } = await import("@/lib/supabase/admin");
    const admin = normalizedEmail ? createAdminClientIfConfigured() : null;

    const [byUserRes, byEmailRes, adminEmailRes] = await Promise.all([
      supabase
        .from("project_contributors")
        .select(selectClause)
        .eq("user_id", userId)
        .order("invited_at", { ascending: false }),
      normalizedEmail
        ? supabase
            .from("project_contributors")
            .select(selectClause)
            .ilike("invited_email", normalizedEmail)
            .order("invited_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      admin && normalizedEmail
        ? admin
            .from("project_contributors")
            .select(selectClause)
            .is("user_id", null)
            .ilike("invited_email", normalizedEmail)
            .order("invited_at", { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

    const mergedMap = new Map<string, ProjectContributor>();
    for (const row of [
      ...(byUserRes.data || []),
      ...(byEmailRes.data || []),
      ...(adminEmailRes.data || []),
    ]) {
      const typed = row as ProjectContributor;
      if (!mergedMap.has(typed.id)) {
        mergedMap.set(typed.id, typed);
      }
    }
    items = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.invited_at).getTime() - new Date(a.invited_at).getTime()
    );
  }

  const pending = items.filter((i) => i.invitation_status === "pending");
  const accepted = items.filter((i) => i.invitation_status === "accepted");
  const declined = items.filter((i) => i.invitation_status === "declined");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">My Contributions</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage pending contributor invitations and accepted team credits displayed on your profile.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No contributor invitations yet"
          description="When project owners invite you by username or email, invitations will appear here for your acceptance."
        />
      ) : (
        <>
          {[
            { title: `Pending Invitations (${pending.length})`, rows: pending, badge: "warning" as const },
            { title: `Accepted Contributions (${accepted.length})`, rows: accepted, badge: "success" as const },
            { title: `Declined Invitations (${declined.length})`, rows: declined, badge: "default" as const },
          ].map(
            (group) =>
              group.rows.length > 0 && (
                <section key={group.title} className="space-y-3">
                  <h2 className="text-base font-semibold text-text-main">{group.title}</h2>
                  <div className="divide-y divide-border-subtle rounded-xl border border-border-main bg-bg-card">
                    {group.rows.map((item) => {
                      const isExpired = Boolean(
                        item.expires_at && new Date(item.expires_at).getTime() <= Date.now()
                      );
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={item.project ? `/projects/${item.project.slug}` : "#"}
                                className="text-base font-semibold text-text-main hover:text-accent"
                              >
                                {item.project?.title || "Project Invitation"}
                              </Link>
                              <Badge variant="sky">{item.role}</Badge>
                              <Badge
                                variant={
                                  isExpired && item.invitation_status === "pending"
                                    ? "error"
                                    : group.badge
                                }
                                className="capitalize"
                              >
                                {isExpired && item.invitation_status === "pending"
                                  ? "expired"
                                  : item.invitation_status}
                              </Badge>
                            </div>
                            {item.contribution_description && (
                              <p className="text-sm text-text-muted">
                                {item.contribution_description}
                              </p>
                            )}
                            <p className="text-xs text-text-subtle">
                              Invited {formatDate(item.invited_at)}
                              {item.accepted_at ? ` · Accepted ${formatDate(item.accepted_at)}` : ""}
                              {item.expires_at && item.invitation_status === "pending"
                                ? ` · Expires ${formatDate(item.expires_at)}`
                                : ""}
                            </p>
                          </div>
                          <InvitationActions
                            invitationId={item.id}
                            status={item.invitation_status}
                            isExpired={isExpired}
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>
              )
          )}
        </>
      )}
    </div>
  );
}
