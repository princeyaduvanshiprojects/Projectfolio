import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  AUTH_NEXT_COOKIE_NAME,
  getSiteUrl,
  getSupabaseEnv,
  isLocalOrigin,
  isPreviewAppOrigin,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import {
  applyAuthCookiesToResponse,
  buildBaseCookieOptions,
  getAuthCookieOptions,
  getRequestHostname,
  isHttpsRequest,
  serializeCookieHeader,
} from "@/lib/supabase/cookies";
import { getSafeRedirectPath } from "@/lib/utils";

const SAFE_HOST_PATTERN = /^[a-z0-9.-]+(?::\d+)?$/i;

function resolveOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = forwardedHost || request.headers.get("host")?.trim();
  const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();

  if (hostHeader && SAFE_HOST_PATTERN.test(hostHeader)) {
    if (isLocalOrigin(hostHeader)) {
      const protocol = protoHeader === "https" ? "https" : "http";
      return `${protocol}://${hostHeader}`;
    }
    if (isPreviewAppOrigin(hostHeader)) {
      return `https://${hostHeader}`;
    }
  }

  return getSiteUrl();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = resolveOrigin(request);
  const isHttps = isHttpsRequest(request) || origin.startsWith("https://");
  const hostname = getRequestHostname(request);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=supabase_not_configured`);
  }

  const safeNext = getSafeRedirectPath(searchParams.get("next"), "/dashboard");
  const cookieStore = await cookies();
  const pendingCookies: Array<{ name: string; value: string; options?: CookieOptions }> = [];
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: buildBaseCookieOptions(isHttps, hostname),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({ name, value, options });
          try {
            cookieStore.set(
              name,
              value,
              getAuthCookieOptions(options, isHttps, hostname)
            );
          } catch {
            // Cookies are also explicitly attached to the redirect response below.
          }
        });
      },
    },
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      skipBrowserRedirect: true,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error || !data?.url) {
    console.error("[auth/google] signInWithOAuth failed:", error?.message);
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  const response = NextResponse.redirect(data.url);
  if (pendingCookies.length > 0) {
    applyAuthCookiesToResponse(response, pendingCookies, isHttps, hostname);
  }

  if (safeNext !== "/dashboard") {
    response.headers.append(
      "Set-Cookie",
      serializeCookieHeader(
        AUTH_NEXT_COOKIE_NAME,
        safeNext,
        getAuthCookieOptions({ maxAge: 600 }, isHttps, hostname)
      )
    );
  } else {
    response.headers.append(
      "Set-Cookie",
      serializeCookieHeader(
        AUTH_NEXT_COOKIE_NAME,
        "",
        getAuthCookieOptions({ maxAge: 0 }, isHttps, hostname)
      )
    );
  }

  return response;
}
