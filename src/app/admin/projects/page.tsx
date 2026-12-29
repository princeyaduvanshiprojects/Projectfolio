import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { ProjectModActions } from "./project-mod-actions";
import type { Project } from "@/lib/types";

export const metadata = { title: "Admin — Projects" };

export default async function AdminProjectsPage() {
  let projects: Project[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select("*, owner:profiles!projects_owner_id_fkey(username, full_name)")
      .order("created_at", { ascending: false })
      .limit(100);
    projects = (data || []) as unknown as Project[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Project Management</h1>
        <p className="mt-1 text-sm text-text-muted">Feature standout student builds or remove inappropriate submissions.</p>
      </div>

      <div className="rounded-xl border border-border-main bg-bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle bg-bg-secondary/60 text-xs text-text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-5 py-3 font-medium">Owner</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Created</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-text-muted">
                    No projects found yet.
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3.5">
                      <Link href={`/projects/${p.slug}`} className="font-medium text-text-main hover:text-accent">
                        {p.title}
                      </Link>
                      {p.is_featured && <Badge variant="accent" className="ml-2">Featured</Badge>}
                      {p.is_draft && <Badge variant="warning" className="ml-2">Draft</Badge>}
                    </td>
                    <td className="px-5 py-3.5 text-text-muted">
                      {p.owner ? `@${p.owner.username}` : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-text-muted">{formatDate(p.created_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <ProjectModActions projectId={p.id} isFeatured={p.is_featured} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
