import type { CookieOptions } from "@supabase/ssr";
import type { NextResponse } from "next/server";

// Browser maximum cookie lifetime (400 days) so Supabase sessions persist
// across page refreshes, new tabs, and full browser restarts until logout or expiry.
export const PERSISTENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export type AuthCookieOptions = CookieOptions & {
  partitioned?: boolean;
};

const EPOCH_DATE = new Date(0);

export function isLocalHostname(hostname?: string): boolean {
  if (!hostname) return false;
  const normalized = hostname.toLowerCase().split(":")[0];
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "[::1]"
  );
}

export function isPreviewHostname(hostname?: string): boolean {
  if (!hostname) return false;
  const normalized = hostname.toLowerCase().split(":")[0];
  return normalized.endsWith(".run.app");
}

export function isHttpsFromHeaders(
  headerStore: Headers,
  fallbackUrl?: string
): boolean {
  const forwardedProto = headerStore
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedProto) {
    return forwardedProto === "https";
  }

  const forwardedHost = headerStore
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || headerStore.get("host")?.trim();
  if (host && isLocalHostname(host)) {
    return false;
  }

  if (fallbackUrl) {
    try {
      return new URL(fallbackUrl).protocol === "https:";
    } catch {
      return false;
    }
  }

  return (
    process.env.NODE_ENV === "production" &&
    !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost")
  );
}

export function isHttpsRequest(request?: Request): boolean {
  if (!request) {
    return (
      process.env.NODE_ENV === "production" &&
      !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost")
    );
  }
  return isHttpsFromHeaders(request.headers, request.url);
}

export function getRequestHostname(request?: Request): string | undefined {
  if (!request) return undefined;
  return getHostnameFromHeaders(request.headers, request.url);
}

export function getHostnameFromHeaders(
  headerStore: Headers,
  fallbackUrl?: string
): string | undefined {
  const forwardedHost = headerStore
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const hostHeader = forwardedHost || headerStore.get("host")?.trim();
  if (hostHeader) {
    return hostHeader.split(":")[0]?.toLowerCase() || undefined;
  }
  if (fallbackUrl) {
    try {
      return new URL(fallbackUrl).hostname.toLowerCase();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

// Share auth cookies seamlessly across projectfolio.store and www.projectfolio.store
// while keeping localhost, *.vercel.app, and preview domains strictly host-only.
export function getCookieDomain(hostname?: string): string | undefined {
  if (!hostname) return undefined;
  const normalized = hostname.toLowerCase().split(":")[0];
  if (
    normalized === "projectfolio.store" ||
    normalized === "www.projectfolio.store"
  ) {
    return ".projectfolio.store";
  }
  return undefined;
}

export function isSupabaseCookieName(name: string): boolean {
  return name.startsWith("sb-") && name.includes("-auth-token");
}

export function isSupabaseAuthSessionCookieName(name: string): boolean {
  return isSupabaseCookieName(name) && !name.endsWith("-code-verifier");
}

export function hasSupabaseAuthCookie(
  cookies: Array<{ name: string; value?: string }>
): boolean {
  return cookies.some(
    (c) =>
      isSupabaseAuthSessionCookieName(c.name) &&
      (c.value === undefined || c.value.length > 0)
  );
}

// Production (projectfolio.store) and localhost strictly use SameSite=Lax.
// AI Studio preview hosts (*.run.app) run inside a cross-site iframe, so HTTPS
// preview cookies use SameSite=None; Secure; Partitioned (CHIPS) so login,
// signup, and sessions work in the embedded preview without weakening prod.
function resolveCrossSiteMode(isHttps?: boolean, hostname?: string) {
  const usePartitioned = Boolean(isHttps && isPreviewHostname(hostname));
  return {
    sameSite: (usePartitioned ? "none" : "lax") as "none" | "lax",
    partitioned: usePartitioned,
  };
}

// Shared base cookie options passed directly into createBrowserClient and
// createServerClient so @supabase/ssr tracks domain/scope consistently.
export function buildBaseCookieOptions(
  isHttps: boolean,
  hostname?: string
): AuthCookieOptions {
  const domain = getCookieDomain(hostname);
  const { sameSite, partitioned } = resolveCrossSiteMode(isHttps, hostname);
  return {
    path: "/",
    sameSite,
    httpOnly: false,
    ...(partitioned ? { partitioned: true } : {}),
    ...(isHttps ? { secure: true } : {}),
    ...(domain ? { domain } : {}),
    maxAge: PERSISTENT_COOKIE_MAX_AGE,
  };
}

export function getAuthCookieOptions(
  options?: AuthCookieOptions,
  isHttps?: boolean,
  hostname?: string
): AuthCookieOptions {
  const isClearing = options?.maxAge === 0;
  // Preserve deliberate host-only deletions emitted by @supabase/ssr when
  // cookieOptions.domain is configured on the client.
  const hasExplicitDomainProp =
    options !== undefined && Object.prototype.hasOwnProperty.call(options, "domain");
  const domain = hasExplicitDomainProp
    ? options.domain
    : isClearing
      ? undefined
      : getCookieDomain(hostname);

  const { sameSite: defaultSameSite, partitioned: defaultPartitioned } =
    resolveCrossSiteMode(isHttps, hostname);
  const usePartitioned = Boolean(options?.partitioned || defaultPartitioned);
  const sameSite = usePartitioned ? "none" : (options?.sameSite ?? defaultSameSite);

  const maxAge = isClearing
    ? 0
    : Math.max(options?.maxAge ?? 0, PERSISTENT_COOKIE_MAX_AGE);

  return {
    ...options,
    path: options?.path ?? "/",
    sameSite,
    httpOnly: options?.httpOnly ?? false,
    ...(usePartitioned ? { partitioned: true } : {}),
    ...(domain ? { domain } : {}),
    ...(isHttps ? { secure: true } : {}),
    maxAge,
    // Also emit explicit Expires for older mobile browsers / WebViews that ignore Max-Age alone.
    expires: isClearing
      ? EPOCH_DATE
      : new Date(Date.now() + maxAge * 1000),
  };
}

export function serializeCookieHeader(
  name: string,
  value: string,
  options: AuthCookieOptions
): string {
  const parts: string[] = [`${name}=${encodeURIComponent(value)}`];
  parts.push(`Path=${options.path ?? "/"}`);

  if (options.domain) {
    parts.push(`Domain=${options.domain}`);
  }
  if (typeof options.maxAge === "number") {
    parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  if (options.expires instanceof Date) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.sameSite) {
    const sameSiteValue =
      typeof options.sameSite === "string"
        ? options.sameSite.charAt(0).toUpperCase() +
          options.sameSite.slice(1).toLowerCase()
        : options.sameSite === true
          ? "Strict"
          : undefined;
    if (sameSiteValue) {
      parts.push(`SameSite=${sameSiteValue}`);
    }
  }
  if (options.secure) {
    parts.push("Secure");
  }
  if (options.httpOnly) {
    parts.push("HttpOnly");
  }
  if (options.partitioned && options.secure) {
    parts.push("Partitioned");
  }

  return parts.join("; ");
}

// Emits Set-Cookie headers directly onto NextResponse so both a legacy host-only
// cleanup header and the authoritative `.projectfolio.store` cookie header can
// coexist without NextResponse.cookies deduplicating them by name.
export function applyAuthCookiesToResponse(
  response: NextResponse,
  cookiesToSet: Array<{ name: string; value: string; options?: AuthCookieOptions }>,
  isHttps: boolean,
  hostname?: string
): void {
  const targetDomain = getCookieDomain(hostname);
  const clearedHostOnly = new Set<string>();

  for (const { name, value, options } of cookiesToSet) {
    const isClearing = !value || options?.maxAge === 0;
    const resolvedOptions = getAuthCookieOptions(
      isClearing ? { ...options, maxAge: 0 } : options,
      isHttps,
      hostname
    );

    // When writing a domain-scoped cookie (session token or PKCE code verifier),
    // clear any stale host-only counterpart first so the browser cannot send an
    // expired host-only cookie ahead of the fresh `.projectfolio.store` cookie.
    if (
      !isClearing &&
      targetDomain &&
      resolvedOptions.domain === targetDomain &&
      isSupabaseCookieName(name) &&
      !clearedHostOnly.has(name)
    ) {
      clearedHostOnly.add(name);
      response.headers.append(
        "Set-Cookie",
        serializeCookieHeader(name, "", {
          path: resolvedOptions.path ?? "/",
          sameSite: resolvedOptions.sameSite ?? "lax",
          secure: isHttps,
          httpOnly: false,
          maxAge: 0,
          expires: EPOCH_DATE,
        })
      );
    }

    response.headers.append(
      "Set-Cookie",
      serializeCookieHeader(name, isClearing ? "" : value, resolvedOptions)
    );
  }
}

export function parseDocumentCookies(): Array<{ name: string; value: string }> {
  if (typeof document === "undefined" || !document.cookie) return [];
  return document.cookie
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const eqIndex = entry.indexOf("=");
      if (eqIndex === -1) return { name: entry, value: "" };
      const name = entry.slice(0, eqIndex).trim();
      const rawValue = entry.slice(eqIndex + 1).trim();
      try {
        return { name, value: decodeURIComponent(rawValue) };
      } catch {
        return { name, value: rawValue };
      }
    });
}
