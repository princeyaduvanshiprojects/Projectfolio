import type { CookieOptions } from "@supabase/ssr";

// Browser maximum cookie lifetime (400 days) so Supabase sessions persist
// across page refreshes, new tabs, and full browser restarts until logout or expiry.
export const PERSISTENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export function isHttpsRequest(request?: Request): boolean {
  if (!request) {
    return process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost");
  }
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedProto) {
    return forwardedProto === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function hasSupabaseAuthCookie(cookies: Array<{ name: string }>): boolean {
  return cookies.some(
    (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token")
  );
}

export function getAuthCookieOptions(
  options?: CookieOptions,
  isHttps?: boolean
): CookieOptions {
  const isClearing = options?.maxAge === 0;
  return {
    ...options,
    path: options?.path ?? "/",
    sameSite: options?.sameSite ?? "lax",
    ...(isHttps ? { secure: true } : {}),
    maxAge: isClearing
      ? 0
      : Math.max(options?.maxAge ?? 0, PERSISTENT_COOKIE_MAX_AGE),
  };
}
