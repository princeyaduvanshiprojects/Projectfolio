import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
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
const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "email",
  "recovery",
  "invite",
  "email_change",
]);

function resolveOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = forwardedHost || request.headers.get("host")?.trim();
  const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();

  if (hostHeader && SAFE_HOST_PATTERN.test(hostHeader)) {
    // Preserve localhost for local dev and *.run.app for preview environments so PKCE cookies stay on the same host.
    if (isLocalOrigin(hostHeader)) {
      const protocol = protoHeader === "https" ? "https" : "http";
      return `${protocol}://${hostHeader}`;
    }
    if (isPreviewAppOrigin(hostHeader)) {
      return `https://${hostHeader}`;
    }
  }

  // Always redirect production and *.vercel.app traffic to the canonical domain from NEXT_PUBLIC_SITE_URL.
  return getSiteUrl();
}

function readNextCookie(rawValue?: string): string | null {
  if (!rawValue) return null;
  try {
    return decodeURIComponent(rawValue);
  } catch {
    return rawValue;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const redirectOrigin = resolveOrigin(request);
  const isHttps = isHttpsRequest(request) || redirectOrigin.startsWith("https://");
  const hostname = getRequestHostname(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${redirectOrigin}/login?error=supabase_not_configured`);
  }

  if (oauthError) {
    console.error("[auth/callback] OAuth provider error:", oauthError, oauthErrorDescription);
    const errorCode =
      oauthError === "access_denied" ? "oauth_cancelled" : "auth_callback_failed";
    return NextResponse.redirect(`${redirectOrigin}/login?error=${errorCode}`);
  }

  const cookieStore = await cookies();
  const rawNext =
    searchParams.get("next") ??
    readNextCookie(cookieStore.get(AUTH_NEXT_COOKIE_NAME)?.value);
  const next = getSafeRedirectPath(rawNext, "/dashboard");
  const hadNextCookie = Boolean(cookieStore.get(AUTH_NEXT_COOKIE_NAME)?.value);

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

  function redirectWithSession(destination: string) {
    const response = NextResponse.redirect(destination);
    if (pendingCookies.length > 0) {
      applyAuthCookiesToResponse(response, pendingCookies, isHttps, hostname);
    }
    if (hadNextCookie) {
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

  let callbackErrorCode = "auth_callback_failed";

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (data.user) {
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("onboarding_completed, is_suspended")
          .eq("id", data.user.id)
          .maybeSingle();

        if (profileError) {
          console.error("[auth/callback] profile lookup failed:", profileError.message);
        } else {
          if (profile?.is_suspended) {
            pendingCookies.length = 0;
            await supabase.auth.signOut();
            return redirectWithSession(`${redirectOrigin}/login?error=account_suspended`);
          }
          if (!profile || !profile.onboarding_completed) {
            const onboardingTarget =
              next !== "/dashboard" && next !== "/onboarding"
                ? `/onboarding?next=${encodeURIComponent(next)}`
                : "/onboarding";
            return redirectWithSession(`${redirectOrigin}${onboardingTarget}`);
          }
        }
      }
      return redirectWithSession(`${redirectOrigin}${next}`);
    }

    const msg = (error.message || "").toLowerCase();
    console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
    if (msg.includes("code verifier") || msg.includes("pkce")) {
      callbackErrorCode = "pkce_missing";
    }
  } else if (tokenHash && type && ALLOWED_OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      const target = type === "recovery" ? "/reset-password" : next;
      return redirectWithSession(`${redirectOrigin}${target}`);
    }
    console.error("[auth/callback] verifyOtp failed:", error.message);
  }

  // If the user already holds a valid session (e.g. hit back/refresh on an already-used
  // callback URL), preserve their session and take them straight to their workspace.
  const { data: existingUserData } = await supabase.auth.getUser();
  if (existingUserData?.user) {
    return redirectWithSession(`${redirectOrigin}${next}`);
  }

  return redirectWithSession(`${redirectOrigin}/login?error=${callbackErrorCode}`);
}
