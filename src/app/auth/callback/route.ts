import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSiteUrl, getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import {
  applyAuthCookiesToResponse,
  buildBaseCookieOptions,
  getAuthCookieOptions,
  getRequestHostname,
  isHttpsRequest,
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

function resolveOrigin(request: Request, fallbackOrigin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = forwardedHost || request.headers.get("host")?.trim();
  const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();

  // Always preserve the exact host the OAuth callback landed on (localhost, www, apex, or preview)
  // so session cookies written for that host remain valid after the redirect.
  if (hostHeader && SAFE_HOST_PATTERN.test(hostHeader)) {
    const isLocal =
      hostHeader.startsWith("localhost") || hostHeader.startsWith("127.0.0.1");
    const protocol =
      protoHeader === "http" || (isLocal && protoHeader !== "https")
        ? "http"
        : "https";
    return `${protocol}://${hostHeader}`;
  }

  if (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  ) {
    return getSiteUrl();
  }

  return fallbackOrigin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const redirectOrigin = resolveOrigin(request, origin);
  const isHttps = isHttpsRequest(request) || redirectOrigin.startsWith("https://");
  const hostname = getRequestHostname(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = getSafeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${redirectOrigin}/login?error=supabase_not_configured`);
  }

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

  function redirectWithSession(destination: string) {
    const response = NextResponse.redirect(destination);
    if (pendingCookies.length > 0) {
      applyAuthCookiesToResponse(response, pendingCookies, isHttps, hostname);
    }
    return response;
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed, is_suspended")
          .eq("id", data.user.id)
          .maybeSingle();

        if (profile?.is_suspended) {
          pendingCookies.length = 0;
          await supabase.auth.signOut();
          return redirectWithSession(`${redirectOrigin}/login?error=account_suspended`);
        }
        if (!profile || !profile.onboarding_completed) {
          return redirectWithSession(`${redirectOrigin}/onboarding`);
        }
      }
      return redirectWithSession(`${redirectOrigin}${next}`);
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
  }

  // If the user already holds a valid session (e.g. hit back/refresh on an already-used
  // callback URL), preserve their session and take them straight to their workspace.
  const { data: existingUserData } = await supabase.auth.getUser();
  if (existingUserData?.user) {
    return redirectWithSession(`${redirectOrigin}${next}`);
  }

  return redirectWithSession(`${redirectOrigin}/login?error=auth_callback_failed`);
}
