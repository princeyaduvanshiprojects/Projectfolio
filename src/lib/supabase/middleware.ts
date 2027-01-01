import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";
import {
  applyAuthCookiesToResponse,
  buildBaseCookieOptions,
  getRequestHostname,
  hasSupabaseAuthCookie,
  isHttpsRequest,
} from "./cookies";
import { getSafeRedirectPath } from "@/lib/utils";

const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/onboarding"];
const AUTH_PAGES = ["/login", "/signup"];

function copyCookies(source: NextResponse, target: NextResponse) {
  const rawHeaders = source.headers.getSetCookie();
  if (rawHeaders.length > 0) {
    rawHeaders.forEach((header) => target.headers.append("Set-Cookie", header));
    return target;
  }
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
  return target;
}

function isPrefetchRequest(request: NextRequest): boolean {
  return (
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch"
  );
}

function isTransientAuthError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; name?: string; message?: string };
  if (typeof err.status === "number" && err.status >= 500) return true;
  const msg = (err.message || "").toLowerCase();
  return (
    err.name === "AuthRetryableFetchError" ||
    msg.includes("fetch failed") ||
    msg.includes("network") ||
    msg.includes("timeout")
  );
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const { pathname } = request.nextUrl;

  // Gracefully pass through when Supabase credentials have not yet been configured
  // or when starting/exchanging an OAuth/OTP callback (prevents stale cookie races).
  if (
    !isSupabaseConfigured() ||
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/auth/google")
  ) {
    return supabaseResponse;
  }

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthPage = AUTH_PAGES.some((page) => pathname === page);
  const hasAuthCookie = hasSupabaseAuthCookie(request.cookies.getAll());

  // Fast path 1: No auth session cookie at all — skip network round-trip completely
  if (!hasAuthCookie) {
    if (isProtected) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return supabaseResponse;
  }

  // Fast path 2: RSC link prefetch — avoid hammering Auth API / refresh token races
  if (isPrefetchRequest(request) && !isAuthPage) {
    return supabaseResponse;
  }

  const isHttps = isHttpsRequest(request);
  const hostname = getRequestHostname(request);
  const { url, anonKey } = getSupabaseEnv();
  const accumulatedSetCookies: Array<{
    name: string;
    value: string;
    options?: Parameters<typeof applyAuthCookiesToResponse>[1][number]["options"];
  }> = [];

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: buildBaseCookieOptions(isHttps, hostname),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          if (value) {
            request.cookies.set(name, value);
          } else {
            request.cookies.delete(name);
          }
        });
        accumulatedSetCookies.push(...cookiesToSet);
        supabaseResponse = NextResponse.next({ request });
        applyAuthCookiesToResponse(
          supabaseResponse,
          accumulatedSetCookies,
          isHttps,
          hostname
        );
      },
    },
  });

  // Verify JWT locally via JWKS when possible (refreshes automatically when expiring).
  // Fall back to getUser() if a stale/expired token edge case occurs while cookies exist.
  let isAuthenticated = false;
  let transientError = false;

  const claimsResult = await supabase.auth.getClaims();
  if (claimsResult.data?.claims?.sub) {
    isAuthenticated = true;
  } else if (claimsResult.error && isTransientAuthError(claimsResult.error)) {
    transientError = true;
  } else {
    const userResult = await supabase.auth.getUser();
    if (userResult.data?.user?.id) {
      isAuthenticated = true;
    } else if (userResult.error && isTransientAuthError(userResult.error)) {
      transientError = true;
    }
  }

  if (!isAuthenticated && isProtected && !transientError) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return copyCookies(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  if (isAuthenticated && isAuthPage) {
    const safeNext = getSafeRedirectPath(
      request.nextUrl.searchParams.get("next"),
      "/dashboard"
    );
    const targetUrl = new URL(safeNext, request.nextUrl.origin);
    return copyCookies(supabaseResponse, NextResponse.redirect(targetUrl));
  }

  return supabaseResponse;
}
