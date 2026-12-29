import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FolderGit2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ProjectCard } from "@/components/projects/project-card";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories, searchProjects } from "@/lib/queries/projects";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === slug);
  return { title: cat ? `${cat.name} Projects` : "Category Projects" };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ userId }, categories, results] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
    searchProjects({ category: slug, sort: "latest", page: 1 }),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-3">
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-main"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Categories
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-text-main">
            {category.name}
          </h1>
          <p className="max-w-2xl text-sm text-text-muted">{category.description}</p>
        </div>

        {results.projects.length === 0 ? (
          <EmptyState
            icon={FolderGit2}
            title={`No projects in ${category.name} yet`}
            description="Be the first student to publish a build in this domain."
            action={
              <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
                Showcase Project
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {results.projects.map((p) => (
              <ProjectCard key={p.id} project={p} isAuthenticated={Boolean(userId)} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
