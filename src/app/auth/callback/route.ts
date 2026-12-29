import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/env";
import { getSafeRedirectPath } from "@/lib/utils";

const SAFE_HOST_PATTERN = /^[a-z0-9.-]+(?::\d+)?$/i;

function resolveOrigin(request: Request, fallbackOrigin: string): string {
  if (process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()) {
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
  const next = getSafeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${redirectOrigin}/login?error=supabase_not_configured`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${redirectOrigin}${next}`);
    }
  }

  return NextResponse.redirect(`${redirectOrigin}/login?error=auth_callback_failed`);
}
