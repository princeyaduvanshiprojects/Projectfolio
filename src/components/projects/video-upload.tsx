"use client";

import * as React from "react";
import { Film, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ALLOWED_VIDEO_TYPES, MAX_VIDEO_SIZE_BYTES } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { sanitizeUrl } from "@/lib/utils";

interface VideoUploadProps {
  userId?: string | null;
  value: string;
  onChange: (url: string) => void;
}

export function isDirectVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url) || url.includes("/project-videos/");
}

export function VideoUpload({ userId, value, onChange }: VideoUploadProps) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setError("Please upload an MP4, WebM, or MOV hardware demo video.");
      return;
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setError("Video size must be 50 MB or less.");
      return;
    }
    if (!isSupabaseConfigured() || !userId) {
      setError("Sign in with Supabase Storage connected to upload demo videos directly, or paste a YouTube/video URL.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("project-videos")
        .upload(fileName, file, { upsert: true, contentType: file.type });

      if (upErr) {
        setError(upErr.message);
      } else {
        const { data } = supabase.storage.from("project-videos").getPublicUrl(fileName);
        onChange(data.publicUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const safePreview = sanitizeUrl(value);
  const canPlayDirect = isDirectVideoUrl(safePreview);

  return (
    <div className="space-y-2.5">
      {canPlayDirect && safePreview ? (
        <div className="relative overflow-hidden rounded-xl border border-border-main bg-black">
          <video
            src={safePreview}
            controls
            preload="metadata"
            className="w-full max-h-[300px]"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Remove video"
            className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-bg-main/85 text-text-main hover:bg-error hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-dashed border-border-main bg-bg-secondary px-4 py-5 text-center text-text-muted hover:bg-surface-hover/50 transition-colors cursor-pointer"
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
          ) : (
            <Film className="h-5 w-5 text-accent-sky" />
          )}
          <div className="text-left">
            <p className="text-sm font-medium text-text-main">
              {uploading ? "Uploading demo video..." : "Upload hardware / demo video"}
            </p>
            <p className="text-xs text-text-subtle">
              MP4, WebM, or MOV (max 50 MB) — or paste a YouTube link below
            </p>
          </div>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_VIDEO_TYPES.join(",")}
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="flex items-center gap-2">
        <Input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://youtube.com/watch?v=... or uploaded MP4/WebM URL"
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
