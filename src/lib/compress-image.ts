/**
 * Compresses and downscales large static images client-side before uploading to
 * Supabase Storage so multi-image project submissions finish much faster.
 * Preserves GIFs (potential animations) and falls back to the original file on error.
 */
export async function optimizeImageForUpload(
  file: File,
  options?: { maxDimension?: number; quality?: number; minBytesToCompress?: number }
): Promise<File> {
  const maxDimension = options?.maxDimension ?? 1920;
  const quality = options?.quality ?? 0.82;
  const minBytesToCompress = options?.minBytesToCompress ?? 350 * 1024;

  if (
    typeof window === "undefined" ||
    file.type === "image/gif" ||
    !file.type.startsWith("image/") ||
    file.size < minBytesToCompress
  ) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    // Skip if already small dimensions and modest byte size
    if (scale === 1 && file.size < 650 * 1024) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const outputType = file.type === "image/png" || file.type === "image/webp" ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, quality)
    );

    if (!blob || blob.size >= file.size * 0.95) {
      return file;
    }

    const ext = outputType === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.${ext}`, {
      type: outputType,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
