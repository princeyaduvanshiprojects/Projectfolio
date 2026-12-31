import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { getSupabaseEnv } from "./env";
import { getAuthCookieOptions } from "./cookies";

export async function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isHttps = forwardedProto
    ? forwardedProto === "https"
    : process.env.NODE_ENV === "production";

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, getAuthCookieOptions(options, isHttps));
          });
        } catch {
          // Called from a Server Component where mutating cookies is not allowed.
          // proxy.ts refreshes sessions before rendering.
        }
      },
    },
  });
}
