import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";
import { PERSISTENT_COOKIE_MAX_AGE } from "./cookies";

let browserClient: SupabaseClient | null = null;

export function createClient(): SupabaseClient {
  if (typeof window !== "undefined" && browserClient) {
    return browserClient;
  }

  const { url, anonKey } = getSupabaseEnv();
  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:";

  const client = createBrowserClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      secure: isHttps,
      maxAge: PERSISTENT_COOKIE_MAX_AGE,
    },
  });

  if (typeof window !== "undefined") {
    browserClient = client;
  }

  return client;
}
