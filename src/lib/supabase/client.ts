import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";
import {
  buildBaseCookieOptions,
  getAuthCookieOptions,
  getCookieDomain,
  isSupabaseAuthSessionCookieName,
  parseDocumentCookies,
  serializeCookieHeader,
} from "./cookies";

const GLOBAL_CLIENT_KEY = "__projectfolioSupabaseBrowserClient";

type GlobalWithSupabase = typeof globalThis & {
  [GLOBAL_CLIENT_KEY]?: SupabaseClient;
};

export function createClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    const existing = (globalThis as GlobalWithSupabase)[GLOBAL_CLIENT_KEY];
    if (existing) {
      return existing;
    }
  }

  const { url, anonKey } = getSupabaseEnv();
  const isBrowser = typeof window !== "undefined";
  const isHttps = isBrowser && window.location.protocol === "https:";
  const hostname = isBrowser ? window.location.hostname : undefined;
  const targetDomain = getCookieDomain(hostname);
  const cookieOptions = buildBaseCookieOptions(isHttps, hostname);

  const client = createBrowserClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    cookieOptions,
    cookies: isBrowser
      ? {
          getAll() {
            return parseDocumentCookies();
          },
          setAll(cookiesToSet) {
            const clearedHostOnly = new Set<string>();
            for (const { name, value, options } of cookiesToSet) {
              const isClearing = !value || options?.maxAge === 0;
              const resolved = getAuthCookieOptions(
                isClearing ? { ...options, maxAge: 0 } : options,
                isHttps,
                hostname
              );

              if (
                !isClearing &&
                targetDomain &&
                resolved.domain === targetDomain &&
                isSupabaseAuthSessionCookieName(name) &&
                !clearedHostOnly.has(name)
              ) {
                clearedHostOnly.add(name);
                document.cookie = serializeCookieHeader(name, "", {
                  path: resolved.path ?? "/",
                  sameSite: resolved.sameSite ?? "lax",
                  secure: isHttps,
                  maxAge: 0,
                  expires: new Date(0),
                });
              }

              document.cookie = serializeCookieHeader(
                name,
                isClearing ? "" : value,
                resolved
              );
            }
          },
        }
      : undefined,
  });

  if (isBrowser) {
    (globalThis as GlobalWithSupabase)[GLOBAL_CLIENT_KEY] = client;
  }

  return client;
}
