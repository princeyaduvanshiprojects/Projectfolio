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
  const { userId, supabaseConfigured } = await getCurrentUserAndProfile();
  let items: ProjectContributor[] = [];

  if (supabaseConfigured && userId) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("project_contributors")
      .select(
        "*, project:projects(id, slug, title, tagline, cover_image_url, status, project_type)"
      )
      .eq("user_id", userId)
      .order("invited_at", { ascending: false });
    items = (data || []) as ProjectContributor[];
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
          description="When project owners invite you by username, invitations will appear here for your acceptance."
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
                    {group.rows.map((item) => (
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
                              {item.project?.title || "Student Project"}
                            </Link>
                            <Badge variant="sky">{item.role}</Badge>
                            <Badge variant={group.badge} className="capitalize">
                              {item.invitation_status}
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
                          </p>
                        </div>
                        <InvitationActions
                          invitationId={item.id}
                          status={item.invitation_status}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )
          )}
        </>
      )}
    </div>
  );
}
