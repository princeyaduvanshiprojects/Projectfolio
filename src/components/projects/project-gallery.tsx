"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Expand, Play, X } from "lucide-react";
import { cn, sanitizeUrl } from "@/lib/utils";
import type { ProjectMedia } from "@/lib/types";

interface ProjectGalleryProps {
  coverImageUrl?: string | null;
  media?: ProjectMedia[];
  projectTitle: string;
}

interface GallerySlide {
  id: string;
  url: string;
  type: "image" | "video";
  alt: string;
  isCover?: boolean;
}

export function ProjectGallery({
  coverImageUrl,
  media = [],
  projectTitle,
}: ProjectGalleryProps) {
  const slides = React.useMemo<GallerySlide[]>(() => {
    const result: GallerySlide[] = [];
    const seen = new Set<string>();

    const safeCover = sanitizeUrl(coverImageUrl);
    if (safeCover) {
      seen.add(safeCover);
      result.push({
        id: "cover",
        url: safeCover,
        type: "image",
        alt: `${projectTitle} cover image`,
        isCover: true,
      });
    }

    const sorted = [...media].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );

    for (const item of sorted) {
      const safeUrl = sanitizeUrl(item.media_url);
      if (!safeUrl || seen.has(safeUrl)) continue;
      seen.add(safeUrl);
      result.push({
        id: item.id,
        url: safeUrl,
        type: item.media_type === "video" ? "video" : "image",
        alt: item.alt_text || projectTitle,
      });
    }

    return result;
  }, [coverImageUrl, media, projectTitle]);

  const imageSlides = React.useMemo(
    () => slides.filter((s) => s.type === "image"),
    [slides]
  );

  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const safeSelectedIndex = selectedIndex < slides.length ? selectedIndex : 0;
  const currentSlide = slides[safeSelectedIndex];

  React.useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + imageSlides.length) % imageSlides.length
        );
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % imageSlides.length
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, imageSlides.length]);

  if (!currentSlide) return null;

  function openLightboxForCurrent() {
    if (currentSlide.type !== "image") return;
    const idx = imageSlides.findIndex((s) => s.id === currentSlide.id);
    setLightboxIndex(idx >= 0 ? idx : 0);
  }

  function stepSlide(delta: -1 | 1) {
    setSelectedIndex((prev) => (prev + delta + slides.length) % slides.length);
  }

  const activeLightbox = lightboxIndex !== null ? imageSlides[lightboxIndex] : null;

  return (
    <div className="space-y-3">
      {/* Large Main Cover / Preview Stage */}
      <div className="group relative overflow-hidden rounded-2xl border border-border-main bg-bg-secondary shadow-lg">
        {currentSlide.type === "video" ? (
          <video
            key={currentSlide.id}
            src={currentSlide.url}
            controls
            preload="metadata"
            className="aspect-[16/9] w-full max-h-[540px] bg-black object-contain"
          />
        ) : (
          <button
            type="button"
            onClick={openLightboxForCurrent}
            aria-label="Open full-size image preview"
            className="block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={currentSlide.id}
              src={currentSlide.url}
              alt={currentSlide.alt}
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full max-h-[540px] object-cover transition-transform duration-200"
            />
          </button>
        )}

        {/* Prev / Next arrows when multiple slides exist */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => stepSlide(-1)}
              aria-label="Previous media"
              className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-main/80 bg-bg-main/80 text-text-main opacity-90 backdrop-blur-sm transition-all hover:bg-bg-main hover:opacity-100 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepSlide(1)}
              aria-label="Next media"
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-main/80 bg-bg-main/80 text-text-main opacity-90 backdrop-blur-sm transition-all hover:bg-bg-main hover:opacity-100 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Counter & Expand control */}
        <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-2">
          {slides.length > 1 && (
            <span className="rounded-md border border-border-main/80 bg-bg-main/80 px-2 py-1 font-mono text-[11px] font-medium tabular-nums text-text-main backdrop-blur-sm">
              {safeSelectedIndex + 1} / {slides.length}
            </span>
          )}
          {currentSlide.type === "image" && (
            <button
              type="button"
              onClick={openLightboxForCurrent}
              aria-label="Expand image"
              className="pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-main/80 bg-bg-main/80 text-text-main opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 focus:opacity-100 hover:bg-bg-main cursor-pointer"
            >
              <Expand className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Product Hunt-style Thumbnail Strip below cover */}
      {slides.length > 1 && (
        <div
          role="tablist"
          aria-label="Project media thumbnails"
          className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1"
        >
          {slides.map((slide, idx) => {
            const active = idx === safeSelectedIndex;
            return (
              <button
                key={slide.id}
                role="tab"
                type="button"
                aria-selected={active}
                aria-label={slide.isCover ? "Cover image" : slide.alt || `Media ${idx + 1}`}
                onClick={() => setSelectedIndex(idx)}
                className={cn(
                  "relative h-14 w-24 sm:h-[68px] sm:w-[116px] shrink-0 overflow-hidden rounded-lg border bg-bg-secondary transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  active
                    ? "border-accent ring-2 ring-accent/35 opacity-100"
                    : "border-border-subtle opacity-65 hover:border-border-main hover:opacity-100"
                )}
              >
                {slide.type === "video" ? (
                  <div className="flex h-full w-full items-center justify-center bg-bg-elevated text-text-main">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-bg-main/85 border border-border-main">
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={slide.url}
                    alt={slide.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Keyboard-Navigable Lightbox */}
      {activeLightbox && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.alt || `${projectTitle} image preview`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between gap-4 text-xs text-white/80">
            <span className="truncate font-medium">
              {activeLightbox.alt || projectTitle}
            </span>
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-mono tabular-nums">
                {lightboxIndex + 1} / {imageSlides.length}
              </span>
              <button
                type="button"
                aria-label="Close image preview"
                onClick={() => setLightboxIndex(null)}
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
            {imageSlides.length > 1 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setLightboxIndex((lightboxIndex - 1 + imageSlides.length) % imageSlides.length)
                }
                className="absolute left-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer sm:left-4"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeLightbox.url}
              alt={activeLightbox.alt || projectTitle}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-full rounded-xl object-contain"
            />

            {imageSlides.length > 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % imageSlides.length)
                }
                className="absolute right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer sm:right-4"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
