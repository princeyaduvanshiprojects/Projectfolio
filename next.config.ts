import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Guard against malformed or truncated container environment secrets shadowing valid .env.local
// values during local/preview development (on Vercel, .env.local is absent).
function sanitizeLocalEnvironment() {
  if (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim().startsWith("sb_secret_")) {
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  }

  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (
    rawSiteUrl &&
    (rawSiteUrl.includes("=") ||
      /\s/.test(rawSiteUrl) ||
      rawSiteUrl.includes("sb_publishable_") ||
      rawSiteUrl.includes("sb_secret_"))
  ) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  }

  const envLocalPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envLocalPath)) return;

  try {
    const lines = fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/);
    const localEnv: Record<string, string> = {};
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      localEnv[key] = val;
    }

    const procPub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    const localPub = localEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (localPub && (!procPub || (localPub.startsWith(procPub) && localPub.length > procPub.length))) {
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = localPub;
    }

    const procUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const localUrl = localEnv.NEXT_PUBLIC_SUPABASE_URL?.trim();
    if (localUrl && (!procUrl || !procUrl.startsWith("http"))) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = localUrl;
    }
  } catch {
    // Ignore .env.local parse errors and rely on existing process.env.
  }
}

sanitizeLocalEnvironment();

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "**.run.app",
    "projectfolio.store",
    "www.projectfolio.store",
  ],
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "127.0.0.1:3000",
        "**.run.app",
        "projectfolio.store",
        "www.projectfolio.store",
      ],
    },
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.supabase.in",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
