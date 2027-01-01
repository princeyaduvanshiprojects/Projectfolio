import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp, { type OverlayOptions, type Sharp } from "sharp";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const MAX_COVER_BYTES = 8 * 1024 * 1024; // 8 MB
const FETCH_TIMEOUT_MS = 5000;

let cachedLogoIconPromise: Promise<Buffer | null> | null = null;

function getLogoIconBuffer(): Promise<Buffer | null> {
  if (!cachedLogoIconPromise) {
    const iconPath = path.join(process.cwd(), "public", "icon-192.png");
    cachedLogoIconPromise = fs
      .readFile(iconPath)
      .then((buf) =>
        sharp(buf)
          .resize(44, 44, { fit: "cover" })
          .composite([
            {
              input: Buffer.from(
                `<svg width="44" height="44" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="44" height="44" rx="10" ry="10" fill="#fff"/></svg>`
              ),
              blend: "dest-in",
            },
          ])
          .png()
          .toBuffer()
      )
      .catch(() => null);
  }
  return cachedLogoIconPromise;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncateText(str: string, maxLen: number): string {
  const clean = str.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function wrapText(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }
  if (current) {
    if (lines.length >= maxLines) {
      lines[maxLines - 1] = truncateText(`${lines[maxLines - 1]} ${current}`, maxCharsPerLine);
    } else {
      lines.push(truncateText(current, maxCharsPerLine));
    }
  }
  return lines.slice(0, maxLines);
}

function isSafeRemoteImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchCoverImageBuffer(rawUrl: string | null | undefined): Promise<Buffer | null> {
  if (!rawUrl || !isSafeRemoteImageUrl(rawUrl)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(rawUrl, {
      signal: controller.signal,
      headers: { Accept: "image/jpeg,image/png,image/webp,image/gif,*/*" },
    });
    if (!res.ok) return null;

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return null;

    const contentLength = Number(res.headers.get("content-length") || "0");
    if (contentLength > MAX_COVER_BYTES) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_COVER_BYTES) return null;
    return Buffer.from(arrayBuf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildBrandBadgeSvg(): Buffer {
  // Bottom-right glass-dark pill hosting icon space (left) + ProjectFolio wordmark
  return Buffer.from(`
    <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pf-scrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#040812" stop-opacity="0" />
          <stop offset="65%" stop-color="#040812" stop-opacity="0.08" />
          <stop offset="100%" stop-color="#040812" stop-opacity="0.38" />
        </linearGradient>
        <linearGradient id="pf-accent-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#25b8fb" />
          <stop offset="100%" stop-color="#06fde0" />
        </linearGradient>
      </defs>

      <!-- Subtle bottom scrim so branding stays legible on any bright/dark cover -->
      <rect x="0" y="420" width="${OG_WIDTH}" height="210" fill="url(#pf-scrim)" />

      <!-- Bottom-right ProjectFolio brand badge -->
      <g transform="translate(898, 536)">
        <rect
          x="0"
          y="0"
          width="274"
          height="68"
          rx="16"
          fill="#0a0e19"
          fill-opacity="0.92"
          stroke="#ffffff"
          stroke-opacity="0.22"
          stroke-width="1.5"
        />
        <!-- Divider line between icon and wordmark -->
        <rect x="70" y="15" width="2.5" height="38" rx="1.25" fill="url(#pf-accent-bar)" />

        <!-- Wordmark -->
        <text
          x="84"
          y="36"
          font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif"
          font-size="25"
          font-weight="700"
          fill="#f8fafc"
          letter-spacing="-0.3"
        >Project<tspan fill="#06fde0">Folio</tspan></text>

        <!-- Subtitle / domain -->
        <text
          x="85"
          y="54"
          font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif"
          font-size="11.5"
          font-weight="500"
          fill="#cbd5e1"
          letter-spacing="0.2"
        >projectfolio.store</text>
      </g>
    </svg>
  `);
}

function buildFallbackBackgroundSvg(params: {
  title: string;
  tagline: string;
  creatorName: string;
}): Buffer {
  const titleLines = wrapText(params.title || "ProjectFolio Showcase", 26, 2);
  const taglineLines = wrapText(
    params.tagline || "Build. Showcase. Get Discovered.",
    50,
    2
  );
  const creator = truncateText(params.creatorName || "ProjectFolio Creator", 36);

  const titleStartY = titleLines.length === 1 ? 265 : 235;
  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="72" y="${titleStartY + idx * 72}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="60" font-weight="700" fill="#f8fafc">${escapeXml(line)}</text>`
    )
    .join("");

  const taglineStartY = titleStartY + titleLines.length * 72 + 12;
  const taglineSvg = taglineLines
    .map(
      (line, idx) =>
        `<text x="72" y="${taglineStartY + idx * 38}" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="26" font-weight="400" fill="#cbd5e1">${escapeXml(line)}</text>`
    )
    .join("");

  return Buffer.from(`
    <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#070d1a" />
          <stop offset="55%" stop-color="#0c172a" />
          <stop offset="100%" stop-color="#07222b" />
        </linearGradient>
        <radialGradient id="glow-a" cx="15%" cy="15%" r="55%">
          <stop offset="0%" stop-color="#0284c7" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="glow-b" cx="85%" cy="85%" r="55%">
          <stop offset="0%" stop-color="#06fde0" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#06fde0" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#bg-grad)" />
      <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#glow-a)" />
      <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#glow-b)" />

      <!-- Top accent bar -->
      <rect x="72" y="76" width="84" height="6" rx="3" fill="#06fde0" />
      <text x="72" y="128" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="20" font-weight="600" fill="#38bdf8" letter-spacing="1.4">FEATURED PROJECT</text>

      ${titleSvg}
      ${taglineSvg}

      <!-- Maker line -->
      <text x="72" y="576" font-family="DejaVu Sans, Liberation Sans, Arial, sans-serif" font-size="24" font-weight="500" fill="#e2e8f0">Built by <tspan font-weight="700" fill="#06fde0">${escapeXml(creator)}</tspan></text>
    </svg>
  `);
}

interface OgProjectRow {
  title: string;
  tagline: string;
  cover_image_url: string | null;
  owner?:
    | { full_name?: string | null; username?: string | null }
    | Array<{ full_name?: string | null; username?: string | null }>
    | null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = (slug || "").trim();

  let title = "ProjectFolio Showcase";
  let tagline = "Build. Showcase. Get Discovered.";
  let creatorName = "ProjectFolio Creator";
  let coverUrl: string | null = null;

  if (cleanSlug && isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("projects")
        .select(
          "title, tagline, cover_image_url, owner:profiles!projects_owner_id_fkey(full_name, username)"
        )
        .eq("slug", cleanSlug)
        .eq("is_draft", false)
        .in("visibility", ["public", "unlisted"])
        .maybeSingle();

      if (data) {
        const row = data as unknown as OgProjectRow;
        title = row.title || title;
        tagline = row.tagline || tagline;
        coverUrl = row.cover_image_url || null;
        const ownerObj = Array.isArray(row.owner) ? row.owner[0] : row.owner;
        if (ownerObj?.full_name?.trim()) {
          creatorName = ownerObj.full_name.trim();
        } else if (ownerObj?.username?.trim()) {
          creatorName = `@${ownerObj.username.trim()}`;
        }
      }
    } catch {
      // Fall back to branded card if DB lookup fails
    }
  }

  const [coverBuffer, logoIconBuffer] = await Promise.all([
    fetchCoverImageBuffer(coverUrl),
    getLogoIconBuffer(),
  ]);

  let basePipeline: Sharp;
  if (coverBuffer) {
    try {
      const normalizedCover = await sharp(coverBuffer)
        .rotate()
        .resize(OG_WIDTH, OG_HEIGHT, { fit: "cover", position: "center" })
        .toBuffer();
      basePipeline = sharp(normalizedCover);
    } catch {
      basePipeline = sharp(buildFallbackBackgroundSvg({ title, tagline, creatorName }));
    }
  } else {
    basePipeline = sharp(buildFallbackBackgroundSvg({ title, tagline, creatorName }));
  }

  const overlays: OverlayOptions[] = [
    { input: buildBrandBadgeSvg(), top: 0, left: 0 },
  ];

  if (logoIconBuffer) {
    overlays.push({ input: logoIconBuffer, top: 548, left: 912 });
  }

  const outputBuffer = await basePipeline
    .composite(overlays)
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return new NextResponse(new Uint8Array(outputBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(outputBuffer.byteLength),
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
