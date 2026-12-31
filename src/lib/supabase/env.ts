export const PRODUCTION_SITE_URL = "https://www.projectfolio.store";
export const AUTH_NEXT_COOKIE_NAME = "pf_auth_next";

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function isVercelHostname(rawHostOrUrl: string): boolean {
  try {
    const hostname = rawHostOrUrl.includes("://")
      ? new URL(rawHostOrUrl).hostname.toLowerCase()
      : rawHostOrUrl.split(":")[0].toLowerCase();
    return hostname.endsWith(".vercel.app");
  } catch {
    return rawHostOrUrl.toLowerCase().includes(".vercel.app");
  }
}

export function isLocalOrigin(rawHostOrUrl: string): boolean {
  try {
    const hostname = rawHostOrUrl.includes("://")
      ? new URL(rawHostOrUrl).hostname.toLowerCase()
      : rawHostOrUrl.split(":")[0].toLowerCase();
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

export function isPreviewAppOrigin(rawHostOrUrl: string): boolean {
  try {
    const hostname = rawHostOrUrl.includes("://")
      ? new URL(rawHostOrUrl).hostname.toLowerCase()
      : rawHostOrUrl.split(":")[0].toLowerCase();
    return hostname.endsWith(".run.app");
  } catch {
    return false;
  }
}

export function getSupabasePublicKey(): string | undefined {
  // Use literal property access so Next.js inlines NEXT_PUBLIC_* vars in browser bundles
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return publishableKey || anonKey || undefined;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publicKey = getSupabasePublicKey();
  return Boolean(
    url &&
      publicKey &&
      url.startsWith("http") &&
      !url.includes("your-project-ref") &&
      publicKey.length > 20
  );
}

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = getSupabasePublicKey();
  if (!url || !anonKey) {
    throw new Error(
      "Supabase environment variables are missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) in .env.local."
    );
  }
  return { url, anonKey };
}

export function getSiteUrl(): string {
  // Literal property access ensures Next.js inlines NEXT_PUBLIC_SITE_URL in client bundles.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl && !isVercelHostname(siteUrl)) {
    return normalizeUrl(siteUrl);
  }

  if (process.env.NODE_ENV === "production") {
    return PRODUCTION_SITE_URL;
  }

  return "http://localhost:3000";
}

// Explicitly returns the exact OAuth callback URL without query strings so it
// matches strict Supabase Redirect URL allowlist entries and avoids 308 redirect hops.
// - Local dev (localhost / 127.0.0.1) & AI Studio preview (*.run.app): preserves origin so PKCE cookies stay on the same host
// - Production / Vercel hostnames: always uses NEXT_PUBLIC_SITE_URL (defaulting to https://www.projectfolio.store)
export function getOAuthCallbackUrl(): string {
  if (
    typeof window !== "undefined" &&
    (isLocalOrigin(window.location.origin) ||
      isPreviewAppOrigin(window.location.origin))
  ) {
    return `${window.location.origin.replace(/\/+$/, "")}/auth/callback`;
  }

  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envSiteUrl && !isLocalOrigin(envSiteUrl) && !isVercelHostname(envSiteUrl)) {
    return `${normalizeUrl(envSiteUrl)}/auth/callback`;
  }

  return `${PRODUCTION_SITE_URL}/auth/callback`;
}
