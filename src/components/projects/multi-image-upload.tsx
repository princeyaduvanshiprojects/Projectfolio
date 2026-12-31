"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn, sanitizeUrl } from "@/lib/utils";
import { optimizeImageForUpload } from "@/lib/compress-image";

export interface ReferenceImageItem {
  url: string;
  alt_text: string;
}

interface MultiImageUploadProps {
  bucket?: "project-media";
  userId?: string | null;
  items: ReferenceImageItem[];
  onChange: (next: ReferenceImageItem[]) => void;
  coverImageUrl?: string;
  onSetCover?: (url: string) => void;
  maxImages?: number;
  projectTitle?: string;
}

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function MultiImageUpload({
  bucket = "project-media",
  userId,
  items,
  onChange,
  coverImageUrl,
  onSetCover,
  maxImages = 12,
  projectTitle,
}: MultiImageUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = React.useState("");
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [brokenUrls, setBrokenUrls] = React.useState<Record<string, boolean>>({});

  const remaining = Math.max(0, maxImages - items.length);

  async function uploadFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setError(null);

    if (remaining <= 0) {
      setError(`You can attach up to ${maxImages} reference images per project.`);
      return;
    }

    if (!isSupabaseConfigured() || !userId) {
      setError(
        "Sign in with Supabase Storage configured to upload files directly, or paste image URLs below."
      );
      return;
    }

    const errors: string[] = [];
    const validFiles: File[] = [];

    for (const file of incoming) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" skipped — use JPEG, PNG, WebP, or GIF.`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        errors.push(`"${file.name}" skipped — max 5 MB per image.`);
        continue;
      }
      validFiles.push(file);
    }

    const queue = validFiles.slice(0, remaining);
    if (validFiles.length > remaining) {
      errors.push(
        `Only ${remaining} more ${remaining === 1 ? "image" : "images"} allowed (limit ${maxImages}).`
      );
    }

    if (queue.length === 0) {
      if (errors.length > 0) setError(errors.join(" "));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    setProgress({ done: 0, total: queue.length });

    const supabase = createClient();
    const results: Array<ReferenceImageItem | null> = new Array(queue.length).fill(null);
    const existingUrls = new Set(items.map((item) => item.url));
    let completed = 0;
    let nextIndex = 0;
    const concurrency = Math.min(3, queue.length);

    async function worker() {
      while (true) {
        const i = nextIndex;
        nextIndex += 1;
        if (i >= queue.length) break;

        const originalFile = queue[i];
        const optimized = await optimizeImageForUpload(originalFile, {
          maxDimension: 1920,
          quality: 0.82,
        });
        const rawExt = optimized.name.split(".").pop()?.toLowerCase() || "";
        const ext = /^[a-z0-9]{2,4}$/.test(rawExt)
          ? rawExt
          : MIME_EXT[optimized.type] || "webp";
        const path = `${userId}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

        const { error: upErr } = await supabase.storage
          .from(bucket)
          .upload(path, optimized, { upsert: true, contentType: optimized.type });

        if (upErr) {
          errors.push(`"${originalFile.name}" failed: ${upErr.message}`);
        } else {
          const { data } = supabase.storage.from(bucket).getPublicUrl(path);
          if (data?.publicUrl && !existingUrls.has(data.publicUrl)) {
            existingUrls.add(data.publicUrl);
            const fallbackLabel = originalFile.name
              .replace(/\.[^.]+$/, "")
              .replace(/[-_]+/g, " ")
              .trim()
              .slice(0, 80);
            results[i] = {
              url: data.publicUrl,
              alt_text:
                fallbackLabel || `${projectTitle || "Project"} reference ${items.length + i + 1}`,
            };
          }
        }
        completed += 1;
        setProgress({ done: completed, total: queue.length });
      }
    }

    try {
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      const uploaded = results.filter((item): item is ReferenceImageItem => Boolean(item));

      if (uploaded.length > 0) {
        onChange([...items, ...uploaded]);
      }
      if (errors.length > 0) {
        setError(errors.join(" "));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleAddUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setError(null);

    if (remaining <= 0) {
      setError(`You can attach up to ${maxImages} reference images per project.`);
      return;
    }

    const safe = sanitizeUrl(trimmed);
    if (!safe) {
      setError("Enter a valid http(s) image URL.");
      return;
    }

    if (items.some((item) => item.url === safe)) {
      setError("This image is already added to your reference gallery.");
      return;
    }

    onChange([
      ...items,
      {
        url: safe,
        alt_text: `${projectTitle || "Project"} reference ${items.length + 1}`,
      },
    ]);
    setUrlInput("");
  }

  function handleRemove(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function handleCaptionChange(index: number, altText: string) {
    const next = [...items];
    next[index] = { ...next[index], alt_text: altText };
    onChange(next);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    if (!isDragging && remaining > 0) setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void uploadFiles(e.dataTransfer.files);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-text-main">
            Reference images &amp; screenshots
          </p>
          <p className="text-xs text-text-muted">
            Add multiple screenshots, circuit diagrams, prototypes, or UI mockups (up to {maxImages}).
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-text-subtle">
          {items.length} / {maxImages}
        </span>
      </div>

      {/* Dropzone & Multi-file trigger */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "rounded-xl border border-dashed p-5 text-center transition-colors",
          isDragging
            ? "border-accent bg-accent/10"
            : "border-border-main bg-bg-secondary/60",
          remaining <= 0 && "opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          disabled={uploading || remaining <= 0}
          onChange={(e) => {
            if (e.target.files) void uploadFiles(e.target.files);
          }}
          className="sr-only"
        />

        <div className="flex flex-col items-center gap-2.5">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-main bg-bg-card text-accent-sky">
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-text-main">
              {uploading && progress
                ? `Uploading ${progress.done} of ${progress.total} images...`
                : isDragging
                ? "Drop images to upload"
                : remaining > 0
                ? "Add reference images from your gallery or drop files here"
                : `Maximum ${maxImages} reference images reached`}
            </p>
            <p className="text-xs text-text-subtle">
              JPEG, PNG, WebP, or GIF · up to 5 MB each · select multiple photos at once
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={uploading || remaining <= 0}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading..." : "Add from Gallery"}
          </Button>
        </div>
      </div>

      {/* Optional URL Adder */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="url"
          value={urlInput}
          disabled={uploading || remaining <= 0}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          placeholder="Or paste a reference image URL (https://...)"
          className="text-xs"
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading || remaining <= 0 || !urlInput.trim()}
          onClick={handleAddUrl}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add URL
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Uploaded Reference Images Grid */}
      {items.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => {
            const safePreview = sanitizeUrl(item.url);
            const isCover = Boolean(coverImageUrl && coverImageUrl === item.url);
            const isBroken = Boolean(brokenUrls[item.url]);

            return (
              <div
                key={`${item.url}-${idx}`}
                className={cn(
                  "flex flex-col overflow-hidden rounded-xl border bg-bg-secondary/70",
                  isCover ? "border-accent/60" : "border-border-main"
                )}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-bg-card">
                  {safePreview && !isBroken ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={safePreview}
                      alt={item.alt_text || `Reference image ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenUrls((prev) => ({ ...prev, [item.url]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-3 text-center text-text-subtle">
                      <ImagePlus className="h-5 w-5" />
                      <span className="text-[11px]">Preview unavailable</span>
                    </div>
                  )}

                  <span className="absolute left-2 top-2 rounded-md border border-border-main/80 bg-bg-main/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-text-main backdrop-blur-sm">
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  <button
                    type="button"
                    aria-label={`Remove reference image ${idx + 1}`}
                    onClick={() => handleRemove(idx)}
                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-main/80 bg-bg-main/85 text-error hover:bg-error hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-col gap-2 p-2.5">
                  <Input
                    type="text"
                    maxLength={200}
                    value={item.alt_text}
                    onChange={(e) => handleCaptionChange(idx, e.target.value)}
                    placeholder="Caption / label (optional)"
                    aria-label={`Caption for reference image ${idx + 1}`}
                    className="h-8 text-xs"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        aria-label={`Move image ${idx + 1} left`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-bg-card text-text-muted hover:text-text-main disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        aria-label={`Move image ${idx + 1} right`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-bg-card text-text-muted hover:text-text-main disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {onSetCover && (
                      <button
                        type="button"
                        onClick={() => onSetCover(item.url)}
                        disabled={isCover}
                        className={cn(
                          "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors",
                          isCover
                            ? "border-accent/50 bg-accent/15 text-accent cursor-default"
                            : "border-border-subtle bg-bg-card text-text-muted hover:border-accent/40 hover:text-text-main cursor-pointer"
                        )}
                      >
                        <Star className={cn("h-3 w-3", isCover && "fill-current")} />
                        {isCover ? "Cover" : "Set Cover"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
