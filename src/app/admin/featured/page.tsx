import Link from "next/link";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { EmptyState } from "@/components/ui/feedback";
import { ProjectModActions } from "../projects/project-mod-actions";
import type { Project } from "@/lib/types";

export const metadata = { title: "Admin — Featured Projects" };

export default async function AdminFeaturedPage() {
  let featured: Project[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select("*, owner:profiles!projects_owner_id_fkey(username, full_name)")
      .eq("is_featured", true)
      .order("updated_at", { ascending: false });
    featured = (data || []) as unknown as Project[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Featured Projects</h1>
        <p className="mt-1 text-sm text-text-muted">Curated student builds highlighted on the landing page.</p>
      </div>
      {featured.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No featured projects yet"
          description="Go to Admin → Projects to feature standout engineering submissions."
        />
      ) : (
        <div className="divide-y divide-border-subtle rounded-xl border border-border-main bg-bg-card">
          {featured.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-4 p-5">
              <div>
                <Link href={`/projects/${p.slug}`} className="font-semibold text-text-main hover:text-accent">
                  {p.title}
                </Link>
                <p className="text-sm text-text-muted">{p.tagline}</p>
              </div>
              <ProjectModActions projectId={p.id} isFeatured />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
