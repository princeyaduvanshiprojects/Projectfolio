export const PRODUCTION_SITE_URL = "https://www.projectfolio.store";
export const AUTH_NEXT_COOKIE_NAME = "pf_auth_next";

function parseValidSiteUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim().replace(/\/+$/, "");
  if (!trimmed) return undefined;
  if (
    trimmed.includes("=") ||
    /\s/.test(trimmed) ||
    trimmed.includes("sb_publishable_") ||
    trimmed.includes("sb_secret_")
  ) {
    return undefined;
  }

  const candidate =
    trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      (!parsed.hostname.includes(".") &&
        parsed.hostname !== "localhost" &&
        parsed.hostname !== "127.0.0.1")
    ) {
      return undefined;
    }
    return parsed.origin;
  } catch {
    return undefined;
  }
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

function sanitizePublicKey(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed.startsWith("sb_secret_")) {
    return undefined;
  }
  return trimmed;
}

export function getSupabasePublicKey(): string | undefined {
  // Use literal property access so Next.js inlines NEXT_PUBLIC_* vars in browser bundles
  const publishableKey = sanitizePublicKey(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  const anonKey = sanitizePublicKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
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
  const siteUrl = parseValidSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (siteUrl && !isVercelHostname(siteUrl)) {
    return siteUrl;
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

  const envSiteUrl = parseValidSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (envSiteUrl && !isLocalOrigin(envSiteUrl) && !isVercelHostname(envSiteUrl)) {
    return `${envSiteUrl}/auth/callback`;
  }

  return `${PRODUCTION_SITE_URL}/auth/callback`;
}

export function resolveSiteUrlFromHeaders(headerStore: Headers): string {
  const forwardedHost = headerStore.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || headerStore.get("host")?.trim();
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();

  if (host) {
    if (isLocalOrigin(host)) {
      const proto = forwardedProto === "https" ? "https" : "http";
      return `${proto}://${host}`;
    }
    if (isPreviewAppOrigin(host)) {
      return `https://${host}`;
    }
  }

  return getSiteUrl();
}
