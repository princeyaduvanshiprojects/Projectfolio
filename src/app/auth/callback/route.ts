import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/env";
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
  if (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  ) {
    return getSiteUrl();
  }
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (!forwardedHost || !SAFE_HOST_PATTERN.test(forwardedHost)) return fallbackOrigin;
  const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = protoHeader === "http" ? "http" : "https";
  return `${protocol}://${forwardedHost}`;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const redirectOrigin = resolveOrigin(request, origin);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = getSafeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${redirectOrigin}/login?error=supabase_not_configured`);
  }

  const supabase = await createClient();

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
          await supabase.auth.signOut();
          return NextResponse.redirect(`${redirectOrigin}/login?error=account_suspended`);
        }
        if (!profile || !profile.onboarding_completed) {
          return NextResponse.redirect(`${redirectOrigin}/onboarding`);
        }
      }
      return NextResponse.redirect(`${redirectOrigin}${next}`);
    }
  } else if (tokenHash && type && ALLOWED_OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      const target = type === "recovery" ? "/reset-password" : next;
      return NextResponse.redirect(`${redirectOrigin}${target}`);
    }
  }

  return NextResponse.redirect(`${redirectOrigin}/login?error=auth_callback_failed`);
}
