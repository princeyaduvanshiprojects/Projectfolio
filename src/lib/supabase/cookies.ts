import type { CookieOptions } from "@supabase/ssr";

// Browser maximum cookie lifetime (400 days) so Supabase sessions persist
// across page refreshes, new tabs, and full browser restarts until logout or expiry.
export const PERSISTENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export function isHttpsRequest(request?: Request): boolean {
  if (!request) {
    return (
      process.env.NODE_ENV === "production" &&
      !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost")
    );
  }
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedProto) {
    return forwardedProto === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function getRequestHostname(request?: Request): string | undefined {
  if (!request) return undefined;
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const hostHeader = forwardedHost || request.headers.get("host")?.trim();
  if (hostHeader) {
    return hostHeader.split(":")[0]?.toLowerCase();
  }
  try {
    return new URL(request.url).hostname.toLowerCase();
  } catch {
    return undefined;
  }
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

export function hasSupabaseAuthCookie(
  cookies: Array<{ name: string }>
): boolean {
  return cookies.some(
    (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token")
  );
}

export function getAuthCookieOptions(
  options?: CookieOptions,
  isHttps?: boolean,
  hostname?: string
): CookieOptions {
  const isClearing = options?.maxAge === 0;
  const domain = options?.domain ?? getCookieDomain(hostname);
  const maxAge = isClearing
    ? 0
    : Math.max(options?.maxAge ?? 0, PERSISTENT_COOKIE_MAX_AGE);

  return {
    ...options,
    path: options?.path ?? "/",
    sameSite: options?.sameSite ?? "lax",
    ...(domain ? { domain } : {}),
    ...(isHttps ? { secure: true } : {}),
    maxAge,
    // Also emit explicit Expires for older mobile browsers / WebViews that ignore Max-Age alone.
    expires: isClearing
      ? new Date(0)
      : new Date(Date.now() + maxAge * 1000),
  };
}
