"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Eye, Heart, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { cn, formatCompactNumber, sanitizeUrl } from "@/lib/utils";
import { toggleBookmarkAction, toggleLikeAction } from "@/lib/actions/projects";
import type { Project } from "@/lib/types";

interface ProjectCardProps {
  project: Project;
  isAuthenticated?: boolean;
  showActions?: boolean;
}

export function ProjectCard({
  project,
  isAuthenticated = false,
  showActions = true,
}: ProjectCardProps) {
  const [liked, setLiked] = React.useState(Boolean(project.user_has_liked));
  const [likesCount, setLikesCount] = React.useState(project.likes_count || 0);
  const [bookmarked, setBookmarked] = React.useState(Boolean(project.user_has_bookmarked));
  const [busy, setBusy] = React.useState(false);

  const safeCover = sanitizeUrl(project.cover_image_url);

  async function handleLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || busy) return;
    setBusy(true);
    const prev = liked;
    setLiked(!prev);
    setLikesCount((c) => Math.max(0, c + (prev ? -1 : 1)));
    const res = await toggleLikeAction(project.id);
    if (!res.ok) {
      setLiked(prev);
      setLikesCount((c) => Math.max(0, c + (prev ? 1 : -1)));
    }
    setBusy(false);
  }

  async function handleBookmark(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || busy) return;
    setBusy(true);
    const prev = bookmarked;
    setBookmarked(!prev);
    const res = await toggleBookmarkAction(project.id);
    if (!res.ok) setBookmarked(prev);
    setBusy(false);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border-main bg-bg-card transition-all duration-200 hover:border-border-main/80 hover:-translate-y-0.5 hover:shadow-lg">
      <Link
        href={`/projects/${project.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-bg-secondary"
      >
        {safeCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeCover}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-bg-elevated text-text-subtle">
            <span className="font-mono text-xs uppercase tracking-wider">
              {project.project_type}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {project.is_featured && (
            <Badge variant="accent" className="bg-bg-main/85 backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              Featured
            </Badge>
          )}
          <Badge
            variant={statusBadgeVariant(project.status)}
            className="bg-bg-main/85 backdrop-blur-sm"
          >
            {project.status}
          </Badge>
        </div>

        {showActions && isAuthenticated && (
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark project"}
            className={cn(
              "absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-sm transition-colors cursor-pointer",
              bookmarked
                ? "border-accent bg-accent text-white"
                : "border-border-main/70 bg-bg-main/75 text-text-main hover:bg-bg-card"
            )}
          >
            <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
          </button>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-text-muted mb-1.5">
          <span className="truncate font-medium text-accent-sky">
            {project.category?.name || project.project_type}
          </span>
          <span className="shrink-0">{project.project_type}</span>
        </div>

        <Link href={`/projects/${project.slug}`} className="group/title">
          <h3 className="text-base font-semibold text-text-main line-clamp-1 group-hover/title:text-accent transition-colors">
            {project.title}
          </h3>
        </Link>

        <p className="mt-1 text-sm text-text-muted line-clamp-2 flex-1">
          {project.tagline}
        </p>

        {project.technologies && project.technologies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 3).map((tech) => (
              <span
                key={tech.id}
                className="rounded border border-border-subtle bg-bg-secondary px-2 py-0.5 font-mono text-[11px] text-text-muted"
              >
                {tech.name}
              </span>
            ))}
            {project.technologies.length > 3 && (
              <span className="rounded border border-border-subtle bg-bg-secondary px-1.5 py-0.5 text-[11px] text-text-subtle">
                +{project.technologies.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
          {project.owner ? (
            <Link
              href={`/u/${project.owner.username}`}
              className="flex min-w-0 items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <Avatar
                src={project.owner.avatar_url}
                name={project.owner.full_name}
                size="xs"
              />
              <span className="truncate text-xs font-medium text-text-main">
                {project.owner.full_name}
              </span>
            </Link>
          ) : (
            <span className="text-xs text-text-subtle">Student Builder</span>
          )}

          <div className="flex shrink-0 items-center gap-3 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1" title="Views">
              <Eye className="h-3.5 w-3.5" />
              {formatCompactNumber(project.views_count || 0)}
            </span>
            {showActions && isAuthenticated ? (
              <button
                type="button"
                onClick={handleLike}
                aria-label={liked ? "Unlike project" : "Like project"}
                className={cn(
                  "inline-flex items-center gap-1 transition-colors cursor-pointer",
                  liked ? "text-error" : "hover:text-text-main"
                )}
              >
                <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
                {formatCompactNumber(likesCount)}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1" title="Likes">
                <Heart className="h-3.5 w-3.5" />
                {formatCompactNumber(likesCount)}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
