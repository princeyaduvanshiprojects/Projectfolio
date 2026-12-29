import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Award,
  Code2,
  ExternalLink,
  FolderGit2,
  Globe,
  GraduationCap,
  Lock,
  MapPin,
  Settings,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Avatar } from "@/components/ui/avatar";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { ProjectCard } from "@/components/projects/project-card";
import { FollowButton } from "@/components/profile/follow-button";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getPublicProfileByUsername } from "@/lib/queries/profiles";
import { formatCompactNumber, formatDate, sanitizeUrl } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return { title: `@${username} — Student Profile` };
}

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { userId } = await getCurrentUserAndProfile();
  const data = await getPublicProfileByUsername(username, userId);

  if (!data) {
    notFound();
  }

  const { profile, projects, contributions, stats, isFollowing } = data;
  const isOwner = userId === profile.id;

  if (profile.visibility === "private" && !isOwner) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="mx-auto flex max-w-2xl flex-1 items-center px-4 py-20">
          <EmptyState
            icon={Lock}
            title="This profile is private"
            description="This student has set their profile visibility to private. Only they can view their full profile."
            action={
              <Link href="/explore" className={buttonClasses("primary", "sm")}>
                Explore Public Projects
              </Link>
            }
          />
        </main>
        <Footer />
      </div>
    );
  }

  const achievements = projects
    .filter((p) => p.achievements && p.achievements.trim())
    .map((p) => ({ title: p.title, slug: p.slug, text: p.achievements! }));

  const githubUrl = sanitizeUrl(profile.github_url);
  const linkedinUrl = sanitizeUrl(profile.linkedin_url);
  const websiteUrl = sanitizeUrl(profile.website_url);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        {/* Profile Header */}
        <section className="rounded-2xl border border-border-main bg-bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar src={profile.avatar_url} name={profile.full_name} size="xl" />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-text-main">
                    {profile.full_name}
                  </h1>
                  <span className="font-mono text-sm text-text-muted">
                    @{profile.username}
                  </span>
                  {profile.visibility === "private" && (
                    <Badge variant="warning">
                      <Lock className="h-3 w-3" /> Private
                    </Badge>
                  )}
                </div>

                {profile.headline && (
                  <p className="text-sm font-medium text-accent-sky">
                    {profile.headline}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-muted">
                  {(profile.education || profile.institution) && (
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="h-3.5 w-3.5 text-text-subtle" />
                      {[profile.education, profile.specialization, profile.institution]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                  {profile.graduation_year && (
                    <span>Class of {profile.graduation_year}</span>
                  )}
                  {profile.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-text-subtle" />
                      {profile.location}
                    </span>
                  )}
                </div>

                {profile.bio && (
                  <p className="max-w-2xl text-sm text-text-muted leading-relaxed pt-1">
                    {profile.bio}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {githubUrl && (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-main bg-bg-secondary px-2.5 py-1 text-xs font-medium text-text-muted hover:text-text-main"
                    >
                      <Code2 className="h-3.5 w-3.5" /> GitHub
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {linkedinUrl && (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-main bg-bg-secondary px-2.5 py-1 text-xs font-medium text-text-muted hover:text-text-main"
                    >
                      LinkedIn
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {websiteUrl && (
                    <a
                      href={websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-main bg-bg-secondary px-2.5 py-1 text-xs font-medium text-text-muted hover:text-text-main"
                    >
                      <Globe className="h-3.5 w-3.5" /> Website
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isOwner ? (
                <Link href="/dashboard/settings" className={buttonClasses("secondary", "sm")}>
                  <Settings className="h-4 w-4" />
                  Edit Profile
                </Link>
              ) : (
                <FollowButton
                  targetUserId={profile.id}
                  username={profile.username}
                  initialFollowing={isFollowing}
                  isAuthenticated={Boolean(userId)}
                />
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border-subtle pt-6 sm:grid-cols-5">
            {[
              { label: "Projects", value: stats.projectsCount },
              { label: "Contributions", value: stats.contributionsCount },
              { label: "Followers", value: stats.followersCount },
              { label: "Following", value: stats.followingCount },
              { label: "Project Views", value: formatCompactNumber(stats.totalViews) },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-xl font-bold text-text-main tabular-nums">{stat.value}</p>
                <p className="text-xs text-text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Skills & Interests */}
        {(profile.skills.length > 0 || profile.interests.length > 0) && (
          <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-text-main">Skills &amp; Technologies</h2>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border border-border-main bg-bg-secondary px-2.5 py-1 font-mono text-xs text-text-main"
                >
                  {skill}
                </span>
              ))}
              {profile.interests.map((interest) => (
                <Badge key={interest} variant="accent">
                  {interest}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {/* Projects */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-text-main">
              Projects ({projects.length})
            </h2>
            {isOwner && (
              <Link href="/dashboard/projects/new" className={buttonClasses("primary", "sm")}>
                New Project
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <EmptyState
              icon={FolderGit2}
              title="No published projects yet"
              description={
                isOwner
                  ? "Publish your first academic, hackathon, or personal build to showcase it here."
                  : "This student hasn't published any public projects yet."
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} isAuthenticated={Boolean(userId)} />
              ))}
            </div>
          )}
        </section>

        {/* Accepted Contributions */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-text-main">
            Accepted Contributions ({contributions.length})
          </h2>
          {contributions.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No accepted team contributions yet"
              description="Verified contributor roles appear here once a student accepts a project invitation."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {contributions.map((c) => (
                <Link
                  key={c.id}
                  href={c.project ? `/projects/${c.project.slug}` : "#"}
                  className="rounded-xl border border-border-main bg-bg-card p-5 hover:border-accent/50 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="sky">{c.role}</Badge>
                    {c.project && (
                      <Badge variant={statusBadgeVariant(c.project.status)}>
                        {c.project.status}
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-text-main">
                    {c.project?.title || "Team Project"}
                  </h3>
                  {c.contribution_description && (
                    <p className="text-sm text-text-muted">{c.contribution_description}</p>
                  )}
                  <p className="text-xs text-text-subtle">
                    Accepted {formatDate(c.accepted_at)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Achievements */}
        {achievements.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-text-main">Achievements &amp; Recognition</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {achievements.map((item) => (
                <Link
                  key={item.slug}
                  href={`/projects/${item.slug}`}
                  className="flex items-start gap-3 rounded-xl border border-border-main bg-bg-card p-5 hover:border-accent/50 transition-colors"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text-main">{item.title}</p>
                    <p className="mt-1 text-sm text-text-muted">{item.text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
