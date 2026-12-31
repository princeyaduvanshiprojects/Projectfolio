"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Eye, Heart, Layers } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatCompactNumber, sanitizeUrl } from "@/lib/utils";
import { toggleBookmarkAction, toggleLikeAction } from "@/lib/actions/projects";
import type { Project } from "@/lib/types";

interface ProjectCardProps {
  project: Project;
  isAuthenticated?: boolean;
  showActions?: boolean;
  onSelect?: (project: Project) => void;
  creatorFallback?: string;
}

export function ProjectCard({
  project,
  isAuthenticated = false,
  showActions = true,
  onSelect,
  creatorFallback = "Student Builder",
}: ProjectCardProps) {
  const [liked, setLiked] = React.useState(Boolean(project.user_has_liked));
  const [likesCount, setLikesCount] = React.useState(project.likes_count || 0);
  const [bookmarked, setBookmarked] = React.useState(Boolean(project.user_has_bookmarked));
  const [busy, setBusy] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);

  const safeCover = sanitizeUrl(project.cover_image_url);

  async function handleLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || busy || onSelect) return;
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
    if (!isAuthenticated || busy || onSelect) return;
    setBusy(true);
    const prev = bookmarked;
    setBookmarked(!prev);
    const res = await toggleBookmarkAction(project.id);
    if (!res.ok) setBookmarked(prev);
    setBusy(false);
  }

  const creatorName = project.owner?.full_name || creatorFallback;
  const media = (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-bg-secondary">
      {safeCover && !imgError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeCover}
          alt={project.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-bg-elevated to-bg-secondary px-4 text-center text-text-subtle">
          <Layers className="h-5 w-5 text-accent-sky/70" />
          <span className="line-clamp-1 text-xs font-medium text-text-muted">
            {project.project_type}
          </span>
        </div>
      )}

      {showActions && isAuthenticated && !onSelect && (
        <button
          type="button"
          onClick={handleBookmark}
          aria-label={bookmarked ? "Remove bookmark" : "Bookmark project"}
          className={cn(
            "absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-sm transition-opacity cursor-pointer",
            bookmarked
              ? "border-accent bg-accent text-accent-fg opacity-100"
              : "border-border-main/80 bg-bg-main/80 text-text-main opacity-0 group-hover:opacity-100 focus:opacity-100"
          )}
        >
          <Bookmark className={cn("h-3.5 w-3.5", bookmarked && "fill-current")} />
        </button>
      )}
    </div>
  );

  const fullHeading = project.tagline
    ? `${project.title} - ${project.tagline}`
    : project.title;

  const details = (
    <div className="flex flex-1 flex-col p-3.5">
      <h3
        title={fullHeading}
        className="line-clamp-2 min-h-[2.6em] text-[13.5px] leading-[1.3] tracking-[-0.01em] text-text-main transition-colors"
      >
        <span className="font-semibold group-hover:text-accent">
          {project.title}
        </span>
        {project.tagline && (
          <span className="font-normal text-text-muted">
            {" "}— {project.tagline}
          </span>
        )}
      </h3>

      <div className="mt-1.5 flex items-center gap-1.5 truncate text-[12px] text-text-muted">
        <span className="truncate">{project.category?.name || project.project_type}</span>
        <span aria-hidden="true" className="text-text-subtle">
          ·
        </span>
        <span className="truncate">{project.project_type}</span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] text-text-muted">
        <div className="flex min-w-0 items-center gap-1.5">
          <Avatar
            src={project.owner?.avatar_url}
            name={creatorName}
            size="xs"
            className="h-5 w-5 text-[9px]"
          />
          <span className="truncate font-medium text-text-muted">{creatorName}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 tabular-nums text-text-subtle">
          <span className="inline-flex items-center gap-1" title="Views">
            <Eye className="h-3.5 w-3.5" />
            {formatCompactNumber(project.views_count || 0)}
          </span>
          {showActions && isAuthenticated && !onSelect ? (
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
  );

  if (onSelect) {
    return (
      <article className="group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-bg-card transition-colors duration-150 hover:border-accent/50">
        <button
          type="button"
          onClick={() => onSelect(project)}
          className="flex h-full w-full flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
        >
          {media}
          {details}
        </button>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-bg-card transition-colors duration-150 hover:border-accent/50">
      <Link href={`/projects/${project.slug}`} className="flex h-full flex-col">
        {media}
        {details}
      </Link>
    </article>
  );
}
