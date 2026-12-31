"use client";

import * as React from "react";
import { ImagePlus, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { cn, sanitizeUrl } from "@/lib/utils";
import { optimizeImageForUpload } from "@/lib/compress-image";

interface ImageUploadProps {
  bucket: "avatars" | "project-media";
  userId?: string | null;
  value: string;
  onChange: (url: string) => void;
  label?: string;
  aspectClass?: string;
}

export function ImageUpload({
  bucket,
  userId,
  value,
  onChange,
  label = "Upload image",
  aspectClass = "aspect-[16/9]",
}: ImageUploadProps) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please upload a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Image size must be 5 MB or less.");
      return;
    }
    if (!isSupabaseConfigured() || !userId) {
      setError("Connect Supabase Storage and sign in to upload files directly, or paste an image URL below.");
      return;
    }

    setUploading(true);
    try {
      const optimized = await optimizeImageForUpload(file, {
        maxDimension: bucket === "avatars" ? 640 : 1920,
      });
      const supabase = createClient();
      const ext = optimized.name.split(".").pop()?.toLowerCase() || "webp";
      const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(fileName, optimized, { upsert: true, contentType: optimized.type });

      if (upErr) {
        setError(upErr.message);
      } else {
        const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
        onChange(data.publicUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const safePreview = sanitizeUrl(value);

  return (
    <div className="space-y-2.5">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-dashed border-border-main bg-bg-secondary",
          aspectClass
        )}
      >
        {safePreview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safePreview}
              alt="Preview"
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Remove image"
              className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-bg-main/85 text-text-main hover:bg-error hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-text-muted hover:bg-surface-hover/50 transition-colors cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
            ) : (
              <ImagePlus className="h-6 w-6 text-text-subtle" />
            )}
            <span className="text-sm font-medium text-text-main">
              {uploading ? "Uploading to Supabase Storage..." : label}
            </span>
            <span className="text-xs text-text-subtle">
              JPEG, PNG, WebP or GIF (max 5 MB)
            </span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="flex items-center gap-2">
        <Input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL (https://...)"
          className="text-xs"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border-main bg-bg-elevated px-3 text-xs font-medium text-text-main hover:bg-surface-hover cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload
        </button>
      </div>

      {error && <p className="text-xs text-error">{error}</p>}
    </div>
  );
}
