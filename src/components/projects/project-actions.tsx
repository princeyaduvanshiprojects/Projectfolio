"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Copy,
  Heart,
  Link2,
  Mail,
  MessageCircle,
  Share2,
  X,
} from "lucide-react";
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
  projectSlug?: string;
  projectTitle?: string;
  projectTagline?: string;
  creatorName?: string;
  creatorUsername?: string;
  shareImageUrl?: string;
  initialLiked: boolean;
  initialLikesCount: number;
  initialBookmarked: boolean;
  initialBookmarksCount: number;
  isAuthenticated: boolean;
  isOwner: boolean;
}

export function ProjectActions({
  projectId,
  projectSlug,
  projectTitle,
  projectTagline,
  creatorName,
  creatorUsername,
  shareImageUrl,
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
  const [copiedMode, setCopiedMode] = React.useState<"link" | "message" | null>(null);
  const [shareMenuOpen, setShareMenuOpen] = React.useState(false);
  const shareContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    recordProjectViewAction(projectId);
  }, [projectId]);

  React.useEffect(() => {
    if (!shareMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        shareContainerRef.current &&
        !shareContainerRef.current.contains(e.target as Node)
      ) {
        setShareMenuOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setShareMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [shareMenuOpen]);

  function getSharePayload() {
    const shareUrl =
      typeof window !== "undefined"
        ? projectSlug
          ? `${window.location.origin}/projects/${projectSlug}`
          : window.location.href
        : "";
    const title = projectTitle?.trim() || "Project on ProjectFolio";
    const tagline = projectTagline?.trim() || "";
    const maker = creatorName?.trim()
      ? creatorUsername?.trim()
        ? `${creatorName.trim()} (@${creatorUsername.trim()})`
        : creatorName.trim()
      : creatorUsername?.trim()
      ? `@${creatorUsername.trim()}`
      : "";

    const textLines = [
      title,
      tagline,
      maker ? `Built by ${maker} on ProjectFolio` : "Shared via ProjectFolio",
    ].filter(Boolean);

    const shareTitle = maker
      ? `${title} — by ${creatorName?.trim() || `@${creatorUsername?.trim()}`} | ProjectFolio`
      : `${title} | ProjectFolio`;

    return {
      url: shareUrl,
      title: shareTitle,
      text: textLines.join("\n"),
      fullMessage: `${textLines.join("\n")}\n${shareUrl}`,
      displayMaker: maker,
    };
  }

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

  async function copyToClipboard(content: string, mode: "link" | "message") {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode((prev) => (prev === mode ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleShareClick() {
    const payload = getSharePayload();
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        return;
      } catch (err) {
        // User dismissed the native share sheet
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        // Fallback to share popover if native share fails (e.g., browser restriction)
      }
    }

    setShareMenuOpen((open) => !open);
  }

  const canUseShareUrls = typeof window !== "undefined" && shareMenuOpen;
  const sharePayload = canUseShareUrls ? getSharePayload() : null;
  const previewSrc =
    shareImageUrl ||
    (projectSlug ? `/api/og/project/${encodeURIComponent(projectSlug)}` : null);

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

      <div ref={shareContainerRef} className="relative">
        <Button
          variant="outline"
          size="sm"
          onClick={handleShareClick}
          aria-expanded={shareMenuOpen}
          aria-haspopup="dialog"
        >
          {copiedMode ? (
            <Check className="h-4 w-4 text-success" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
          {copiedMode === "link"
            ? "Link Copied"
            : copiedMode === "message"
            ? "Message Copied"
            : "Share"}
        </Button>

        {shareMenuOpen && sharePayload && (
          <div
            role="dialog"
            aria-label="Share project"
            className="absolute left-0 sm:left-auto sm:right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border-main bg-bg-card p-3.5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text-main">Share Project</p>
              <button
                type="button"
                onClick={() => setShareMenuOpen(false)}
                aria-label="Close share menu"
                className="rounded-md p-1 text-text-subtle hover:bg-surface-hover hover:text-text-main cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-border-subtle bg-bg-secondary">
              {previewSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewSrc}
                  alt={projectTitle || "Project share preview"}
                  className="aspect-[1200/630] w-full object-cover"
                />
              )}
              <div className="p-2.5 space-y-0.5">
                <p className="truncate text-xs font-semibold text-text-main">
                  {projectTitle || "ProjectFolio Showcase"}
                </p>
                {projectTagline && (
                  <p className="line-clamp-2 text-[11px] text-text-muted leading-snug">
                    {projectTagline}
                  </p>
                )}
                {sharePayload.displayMaker && (
                  <p className="pt-0.5 text-[11px] font-medium text-accent-sky">
                    Built by {sharePayload.displayMaker}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(sharePayload.fullMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShareMenuOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs font-medium text-text-main hover:border-[#25D366]/50 hover:bg-[#25D366]/10 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(sharePayload.url)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShareMenuOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs font-medium text-text-main hover:border-[#0A66C2]/50 hover:bg-[#0A66C2]/10 transition-colors"
              >
                <Share2 className="h-3.5 w-3.5 text-[#0A66C2]" />
                LinkedIn
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(sharePayload.text)}&url=${encodeURIComponent(sharePayload.url)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShareMenuOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs font-medium text-text-main hover:border-border-main hover:bg-surface-hover transition-colors"
              >
                <Share2 className="h-3.5 w-3.5 text-text-muted" />
                X / Twitter
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent(sharePayload.title)}&body=${encodeURIComponent(sharePayload.fullMessage)}`}
                onClick={() => setShareMenuOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs font-medium text-text-main hover:border-accent/50 hover:bg-accent/10 transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-accent" />
                Email
              </a>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-border-subtle pt-2.5">
              <button
                type="button"
                onClick={() => copyToClipboard(sharePayload.url, "link")}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-accent-fg hover:bg-accent-hover transition-colors cursor-pointer"
              >
                {copiedMode === "link" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    Copy Project Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard(sharePayload.fullMessage, "message")}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border-main bg-bg-secondary px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text-main hover:bg-surface-hover transition-colors cursor-pointer"
              >
                {copiedMode === "message" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" />
                    Copied Title, Tagline &amp; Link
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Full Share Message
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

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
