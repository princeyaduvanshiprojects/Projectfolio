"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Check, Heart, Share2 } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { ReportDialog } from "./report-dialog";
import {
  recordProjectViewAction,
  toggleBookmarkAction,
  toggleLikeAction,
} from "@/lib/actions/projects";
import { cn } from "@/lib/utils";

interface ProjectActionsProps {
  projectId: string;
  initialLiked: boolean;
  initialLikesCount: number;
  initialBookmarked: boolean;
  initialBookmarksCount: number;
  isAuthenticated: boolean;
  isOwner: boolean;
}

export function ProjectActions({
  projectId,
  initialLiked,
  initialLikesCount,
  initialBookmarked,
  initialBookmarksCount,
  isAuthenticated,
  isOwner,
}: ProjectActionsProps) {
  const [liked, setLiked] = React.useState(initialLiked);
  const [likesCount, setLikesCount] = React.useState(initialLikesCount);
  const [bookmarked, setBookmarked] = React.useState(initialBookmarked);
  const [bookmarksCount, setBookmarksCount] = React.useState(initialBookmarksCount);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    recordProjectViewAction(projectId);
  }, [projectId]);

  async function handleLike() {
    if (!isAuthenticated) return;
    const prev = liked;
    setLiked(!prev);
    setLikesCount((c) => Math.max(0, c + (prev ? -1 : 1)));
    const res = await toggleLikeAction(projectId);
    if (!res.ok) {
      setLiked(prev);
      setLikesCount((c) => Math.max(0, c + (prev ? 1 : -1)));
    }
  }

  async function handleBookmark() {
    if (!isAuthenticated) return;
    const prev = bookmarked;
    setBookmarked(!prev);
    setBookmarksCount((c) => Math.max(0, c + (prev ? -1 : 1)));
    const res = await toggleBookmarkAction(projectId);
    if (!res.ok) {
      setBookmarked(prev);
      setBookmarksCount((c) => Math.max(0, c + (prev ? 1 : -1)));
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isAuthenticated ? (
        <>
          <Button
            variant={liked ? "primary" : "secondary"}
            size="sm"
            onClick={handleLike}
          >
            <Heart className={cn("h-4 w-4", liked && "fill-current")} />
            {liked ? "Liked" : "Like"} ({likesCount})
          </Button>
          <Button
            variant={bookmarked ? "primary" : "secondary"}
            size="sm"
            onClick={handleBookmark}
          >
            <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
            {bookmarked ? "Saved" : "Save"} ({bookmarksCount})
          </Button>
        </>
      ) : (
        <Link href="/login" className={buttonClasses("secondary", "sm")}>
          <Heart className="h-4 w-4" />
          Sign in to Like ({likesCount})
        </Link>
      )}

      <Button variant="outline" size="sm" onClick={handleShare}>
        {copied ? <Check className="h-4 w-4 text-success" /> : <Share2 className="h-4 w-4" />}
        {copied ? "Link Copied" : "Share"}
      </Button>

      {isOwner ? (
        <Link
          href={`/dashboard/projects/${projectId}/edit`}
          className={buttonClasses("outline", "sm")}
        >
          Manage Project
        </Link>
      ) : (
        <ReportDialog
          targetType="project"
          targetId={projectId}
          isAuthenticated={isAuthenticated}
        />
      )}
    </div>
  );
}
