import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  BookOpen,
  Code2,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Play,
  Sparkles,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Avatar } from "@/components/ui/avatar";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectActions } from "@/components/projects/project-actions";
import { AuthorCollabLinks } from "@/components/projects/author-collab-links";
import { ProjectGallery } from "@/components/projects/project-gallery";
import { ReviewSection } from "@/components/projects/review-section";
import { CommentSection } from "@/components/projects/comment-section";
import { TrackViewEvent } from "@/components/analytics/track-view-event";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getProjectBySlug } from "@/lib/queries/projects";
import { getSiteUrl } from "@/lib/supabase/env";
import { formatCompactNumber, formatDate, sanitizeUrl } from "@/lib/utils";
import type { CommentItem, Review } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { userId } = await getCurrentUserAndProfile();
  const data = await getProjectBySlug(slug, userId);
  if (!data) return { title: "Project Not Found" };

  const { project } = data;
  const siteUrl = getSiteUrl().replace(/\/+$/, "");
  const creatorName =
    project.owner?.full_name?.trim() ||
    (project.owner?.username ? `@${project.owner.username}` : "ProjectFolio Creator");
  const versionParam = project.updated_at
    ? `?v=${encodeURIComponent(new Date(project.updated_at).getTime().toString(36))}`
    : "";
  const canonicalUrl = `${siteUrl}/projects/${encodeURIComponent(project.slug)}`;
  const ogImageUrl = `${siteUrl}/api/og/project/${encodeURIComponent(project.slug)}${versionParam}`;
  const shareTitle = `${project.title} — Built by ${creatorName}`;
  const shareDescription = project.owner?.username
    ? `${project.tagline} • By ${creatorName} (@${project.owner.username}) on ProjectFolio`
    : `${project.tagline} • By ${creatorName} on ProjectFolio`;

  return {
    title: project.title,
    description: shareDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      url: canonicalUrl,
      siteName: "ProjectFolio",
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: `${project.title} by ${creatorName} — ProjectFolio`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: shareDescription,
      images: [ogImageUrl],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { userId } = await getCurrentUserAndProfile();
  const data = await getProjectBySlug(slug, userId);

  if (!data) notFound();

  const { project, reviews, comments, related } = data;
  const isOwner = userId === project.owner_id;
  // Rule: Only ACCEPTED contributors appear publicly!
  const acceptedContributors = (project.contributors || []).filter(
    (c) => c.invitation_status === "accepted"
  );

  const safeCover = sanitizeUrl(project.cover_image_url);
  const links = [
    { label: "GitHub Repository", url: sanitizeUrl(project.github_url), icon: Code2 },
    { label: "Live Demo", url: sanitizeUrl(project.demo_url), icon: ExternalLink },
    { label: "Documentation", url: sanitizeUrl(project.documentation_url), icon: BookOpen },
    { label: "Video Demo", url: sanitizeUrl(project.video_url), icon: Play },
    { label: "Research Paper", url: sanitizeUrl(project.paper_url), icon: FileText },
  ].filter((l): l is { label: string; url: string; icon: typeof Code2 } => Boolean(l.url));

  return (
    <div className="min-h-screen flex flex-col">
      <TrackViewEvent
        type="project_view"
        projectSlug={project.slug}
        category={project.category?.slug || project.category?.name}
        projectType={project.project_type}
        status={project.status}
      />
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* Hero / Header */}
        <article className="space-y-8">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {project.category && (
                <Link href={`/categories/${project.category.slug}`}>
                  <Badge variant="sky">{project.category.name}</Badge>
                </Link>
              )}
              <Badge variant="default">{project.project_type}</Badge>
              <Badge variant={statusBadgeVariant(project.status)}>{project.status}</Badge>
              {project.is_featured && (
                <Badge variant="accent">
                  <Sparkles className="h-3 w-3" /> Featured
                </Badge>
              )}
              {project.is_draft && <Badge variant="warning">Draft</Badge>}
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-text-main sm:text-4xl">
                {project.title}
              </h1>
              <p className="text-lg text-text-muted leading-relaxed">
                {project.tagline}
              </p>
            </div>

            <div className="space-y-3 border-y border-border-subtle py-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                {project.owner && (
                  <Link
                    href={`/u/${project.owner.username}`}
                    className="flex items-center gap-3 hover:opacity-85 transition-opacity"
                  >
                    <Avatar
                      src={project.owner.avatar_url}
                      name={project.owner.full_name}
                      size="md"
                    />
                    <div>
                      <p className="text-sm font-semibold text-text-main">
                        {project.owner.full_name}
                      </p>
                      <p className="text-xs text-text-muted">
                        {[project.owner.education, project.owner.institution]
                          .filter(Boolean)
                          .join(" · ") || `@${project.owner.username}`}
                      </p>
                    </div>
                  </Link>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {formatCompactNumber(project.views_count || 0)} views
                  </span>
                  <span>Published {formatDate(project.published_at || project.created_at)}</span>
                </div>
              </div>

              {project.owner && (
                <AuthorCollabLinks profile={project.owner} className="sm:pl-[52px]" />
              )}
            </div>

            <ProjectActions
              projectId={project.id}
              projectSlug={project.slug}
              projectTitle={project.title}
              projectTagline={project.tagline}
              creatorName={project.owner?.full_name || undefined}
              creatorUsername={project.owner?.username || undefined}
              shareImageUrl={`/api/og/project/${encodeURIComponent(project.slug)}${
                project.updated_at
                  ? `?v=${encodeURIComponent(new Date(project.updated_at).getTime().toString(36))}`
                  : ""
              }`}
              initialLiked={Boolean(project.user_has_liked)}
              initialLikesCount={project.likes_count || 0}
              initialBookmarked={Boolean(project.user_has_bookmarked)}
              initialBookmarksCount={project.bookmarks_count || 0}
              isAuthenticated={Boolean(userId)}
              isOwner={isOwner}
            />
          </div>

          {/* Cover Image & Reference Thumbnails (Product Hunt style) */}
          {(safeCover || (project.media && project.media.length > 0)) && (
            <ProjectGallery
              coverImageUrl={safeCover}
              media={project.media || []}
              projectTitle={project.title}
            />
          )}

          {/* Main Grid */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <section className="rounded-2xl border border-border-main bg-bg-card p-6 space-y-3">
                <h2 className="text-lg font-semibold text-text-main">Project Overview</h2>
                <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                  {project.description}
                </p>
              </section>

              {(project.problem_statement || project.solution) && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {project.problem_statement && (
                    <section className="rounded-2xl border border-border-main bg-bg-card p-6 space-y-2.5">
                      <h2 className="text-base font-semibold text-text-main">Problem Statement</h2>
                      <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                        {project.problem_statement}
                      </p>
                    </section>
                  )}
                  {project.solution && (
                    <section className="rounded-2xl border border-border-main bg-bg-card p-6 space-y-2.5">
                      <h2 className="text-base font-semibold text-text-main">Proposed Solution</h2>
                      <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                        {project.solution}
                      </p>
                    </section>
                  )}
                </div>
              )}

              {project.features && (
                <section className="rounded-2xl border border-border-main bg-bg-card p-6 space-y-2.5">
                  <h2 className="text-lg font-semibold text-text-main">Key Features</h2>
                  <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                    {project.features}
                  </p>
                </section>
              )}

              {project.how_it_works && (
                <section className="rounded-2xl border border-border-main bg-bg-card p-6 space-y-2.5">
                  <h2 className="text-lg font-semibold text-text-main">How It Works</h2>
                  <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">
                    {project.how_it_works}
                  </p>
                </section>
              )}

              {project.video_url &&
                (/\.(mp4|webm|mov)(\?.*)?$/i.test(project.video_url) ||
                  project.video_url.includes("/project-videos/")) &&
                sanitizeUrl(project.video_url) && (
                  <section className="space-y-3">
                    <h2 className="text-lg font-semibold text-text-main">Demo Video</h2>
                    <div className="overflow-hidden rounded-2xl border border-border-main bg-black">
                      <video
                        src={sanitizeUrl(project.video_url)!}
                        controls
                        preload="metadata"
                        className="w-full max-h-[480px]"
                      />
                    </div>
                  </section>
                )}

            </div>

            {/* Sidebar Details */}
            <aside className="space-y-6">
              {links.length > 0 && (
                <section className="rounded-2xl border border-border-main bg-bg-card p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-text-main">Project Links</h2>
                  <div className="space-y-2">
                    {links.map((link) => (
                      <a
                        key={link.label}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3.5 py-2.5 text-sm font-medium text-text-main hover:border-accent/50 transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <link.icon className="h-4 w-4 text-accent-sky" />
                          {link.label}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-text-subtle" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {project.technologies && project.technologies.length > 0 && (
                <section className="rounded-2xl border border-border-main bg-bg-card p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-text-main">Technology Stack</h2>
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <Link
                        key={tech.id}
                        href={`/explore?tech=${tech.slug}`}
                        className="rounded-md border border-border-subtle bg-bg-secondary px-2.5 py-1 font-mono text-xs text-text-main hover:border-accent/50"
                      >
                        {tech.name}
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {(project.academic_context || project.achievements) && (
                <section className="rounded-2xl border border-border-main bg-bg-card p-5 space-y-3">
                  {project.academic_context && (
                    <div className="space-y-1">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                        <GraduationCap className="h-3.5 w-3.5" /> Academic Context
                      </p>
                      <p className="text-sm text-text-main">{project.academic_context}</p>
                    </div>
                  )}
                  {project.achievements && (
                    <div className="space-y-1 pt-2 border-t border-border-subtle">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning">
                        <Award className="h-3.5 w-3.5" /> Achievements
                      </p>
                      <p className="text-sm text-text-main">{project.achievements}</p>
                    </div>
                  )}
                </section>
              )}

              {/* Verified Contributors */}
              <section className="rounded-2xl border border-border-main bg-bg-card p-5 space-y-3">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-text-main">
                  <Users className="h-4 w-4 text-accent" />
                  Contributors ({acceptedContributors.length + 1})
                </h2>

                <div className="space-y-3">
                  {project.owner && (
                    <Link
                      href={`/u/${project.owner.username}`}
                      className="flex items-start gap-2.5 rounded-lg p-1.5 hover:bg-surface-hover transition-colors"
                    >
                      <Avatar
                        src={project.owner.avatar_url}
                        name={project.owner.full_name}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-medium text-text-main">
                          {project.owner.full_name}
                        </p>
                        <p className="text-xs text-accent">Project Lead / Owner</p>
                      </div>
                    </Link>
                  )}

                  {acceptedContributors.map((c) => (
                    <Link
                      key={c.id}
                      href={c.profile ? `/u/${c.profile.username}` : "#"}
                      className="flex items-start gap-2.5 rounded-lg p-1.5 hover:bg-surface-hover transition-colors"
                    >
                      <Avatar
                        src={c.profile?.avatar_url}
                        name={c.profile?.full_name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-main truncate">
                          {c.profile?.full_name}
                        </p>
                        <p className="text-xs text-accent-sky">{c.role}</p>
                        {c.contribution_description && (
                          <p className="mt-0.5 text-xs text-text-muted">
                            {c.contribution_description}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </aside>
          </div>

          {/* Reviews */}
          <ReviewSection
            projectId={project.id}
            projectSlug={project.slug}
            reviews={reviews as unknown as Review[]}
            currentUserId={userId}
            isOwner={isOwner}
          />

          {/* Comments */}
          <CommentSection
            projectId={project.id}
            projectSlug={project.slug}
            comments={comments as unknown as CommentItem[]}
            currentUserId={userId}
            projectOwnerId={project.owner_id}
          />

          {/* Related Projects */}
          {related.length > 0 && (
            <section className="space-y-4 pt-4">
              <h2 className="text-xl font-bold text-text-main">Related Projects</h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {related.map((p) => (
                  <ProjectCard key={p.id} project={p} isAuthenticated={Boolean(userId)} />
                ))}
              </div>
            </section>
          )}
        </article>
      </main>
      <Footer />
    </div>
  );
}
