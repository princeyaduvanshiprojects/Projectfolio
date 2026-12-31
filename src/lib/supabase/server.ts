import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { getSupabaseEnv } from "./env";
import {
  buildBaseCookieOptions,
  getAuthCookieOptions,
  getHostnameFromHeaders,
  isHttpsFromHeaders,
} from "./cookies";

export async function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const isHttps = isHttpsFromHeaders(headerStore);
  const hostname = getHostnameFromHeaders(headerStore);

  return createServerClient(url, anonKey, {
    cookieOptions: buildBaseCookieOptions(isHttps, hostname),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(
              name,
              value,
              getAuthCookieOptions(options, isHttps, hostname)
            );
          });
        } catch {
          // Called from a Server Component where mutating cookies is not allowed.
          // proxy.ts refreshes sessions before rendering.
        }
      },
    },
  });
}
