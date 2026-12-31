import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories, getTechnologies } from "@/lib/queries/projects";
import { createClient } from "@/lib/supabase/server";
import { ProjectForm } from "@/components/projects/project-form";
import { ContributorManager } from "@/components/projects/contributor-manager";
import { buttonClasses } from "@/components/ui/button";
import type { Project, ProjectContributor, Technology } from "@/lib/types";

export const metadata = {
  title: "Edit Project",
};

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId, supabaseConfigured } = await getCurrentUserAndProfile();

  if (!supabaseConfigured || !userId) {
    redirect("/dashboard/projects");
  }

  const supabase = await createClient();
  const [{ data: raw }, categories, technologies] = await Promise.all([
    supabase
      .from("projects")
      .select(
        `*,
         project_technologies(technology:technologies(id, name, slug, category)),
         media:project_media(*),
         contributors:project_contributors(*, profile:profiles!project_contributors_user_id_fkey(id, username, full_name, avatar_url, headline, institution))`
      )
      .eq("id", id)
      .maybeSingle(),
    getCategories(),
    getTechnologies(),
  ]);

  if (!raw || raw.owner_id !== userId) {
    notFound();
  }

  const pt = (raw.project_technologies as Array<{ technology: Technology }> | undefined) || [];
  const sortedMedia = [...((raw.media as Project["media"]) || [])].sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
  );
  const project: Project = {
    ...(raw as unknown as Project),
    technologies: pt.map((x) => x.technology).filter(Boolean),
    media: sortedMedia,
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Edit project
          </h1>
          <p className="mt-1 text-sm text-text-muted">{project.title}</p>
        </div>
        <Link
          href={`/projects/${project.slug}`}
          className={buttonClasses("outline", "sm")}
        >
          View Public Page
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ProjectForm
        mode="edit"
        userId={userId}
        categories={categories}
        technologies={technologies}
        initialProject={project}
      />

      <ContributorManager
        projectId={project.id}
        contributors={(project.contributors || []) as ProjectContributor[]}
      />
    </div>
  );
}
