"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { sanitizeUrl } from "@/lib/utils";
import type { ProjectMedia } from "@/lib/types";

interface ProjectGalleryProps {
  media: ProjectMedia[];
  projectTitle: string;
}

export function ProjectGallery({ media, projectTitle }: ProjectGalleryProps) {
  const safeMedia = React.useMemo(
    () =>
      [...media]
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
        .map((item) => ({ ...item, safeUrl: sanitizeUrl(item.media_url) }))
        .filter((item): item is ProjectMedia & { safeUrl: string } => Boolean(item.safeUrl)),
    [media]
  );

  const images = React.useMemo(
    () => safeMedia.filter((item) => item.media_type !== "video"),
    [safeMedia]
  );

  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveIndex(null);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        );
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % images.length
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, images.length]);

  if (safeMedia.length === 0) return null;

  const activeImage = activeIndex !== null ? images[activeIndex] : null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-text-main">
          Reference Images &amp; Gallery
        </h2>
        <span className="font-mono text-xs tabular-nums text-text-subtle">
          {safeMedia.length} {safeMedia.length === 1 ? "item" : "items"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {safeMedia.map((m) => {
          if (m.media_type === "video") {
            return (
              <figure
                key={m.id}
                className="overflow-hidden rounded-xl border border-border-main bg-bg-secondary"
              >
                <video
                  src={m.safeUrl}
                  controls
                  preload="metadata"
                  className="aspect-[16/10] w-full bg-black object-cover"
                />
                {m.alt_text && (
                  <figcaption className="border-t border-border-subtle px-3 py-2 text-xs text-text-muted">
                    {m.alt_text}
                  </figcaption>
                )}
              </figure>
            );
          }

          const imageIdx = images.findIndex((img) => img.id === m.id);
          return (
            <figure
              key={m.id}
              className="group overflow-hidden rounded-xl border border-border-main bg-bg-secondary transition-colors hover:border-accent/50"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(imageIdx >= 0 ? imageIdx : 0)}
                className="relative block w-full overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.safeUrl}
                  alt={m.alt_text || projectTitle}
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <span className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-main/80 bg-bg-main/80 text-text-main opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </button>
              {m.alt_text && (
                <figcaption className="border-t border-border-subtle px-3 py-2 text-xs text-text-muted line-clamp-2">
                  {m.alt_text}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>

      {activeImage && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.alt_text || `${projectTitle} image preview`}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between gap-4 text-xs text-white/80">
            <span className="truncate font-medium">
              {activeImage.alt_text || projectTitle}
            </span>
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-mono tabular-nums">
                {activeIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                aria-label="Close image preview"
                onClick={() => setActiveIndex(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[82vh] w-full max-w-5xl items-center justify-center"
          >
            {images.length > 1 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setActiveIndex((activeIndex - 1 + images.length) % images.length)
                }
                className="absolute left-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer sm:left-4"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.safeUrl}
              alt={activeImage.alt_text || projectTitle}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-full rounded-xl object-contain"
            />

            {images.length > 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setActiveIndex((activeIndex + 1) % images.length)}
                className="absolute right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer sm:right-4"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
