"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  getCookieDomain,
  isPreviewHostname,
  serializeCookieHeader,
} from "@/lib/supabase/cookies";
import {
  AUTH_NEXT_COOKIE_NAME,
  getOAuthCallbackUrl,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import { getSafeRedirectPath } from "@/lib/utils";
import { setPendingOAuthMode } from "@/lib/analytics/ga4";

interface GoogleAuthButtonProps {
  mode: "login" | "signup";
  next?: string;
  onError?: (message: string) => void;
  disabled?: boolean;
}

export function GoogleAuthButton({
  mode,
  next = "/dashboard",
  onError,
  disabled = false,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = React.useState(false);
  const submittingRef = React.useRef(false);

  async function handleGoogleAuth() {
    if (submittingRef.current || loading || disabled) return;

    if (!isSupabaseConfigured()) {
      onError?.(
        "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are not configured yet."
      );
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const supabase = createClient();
      const safeNext = getSafeRedirectPath(
        next,
        mode === "signup" ? "/onboarding" : "/dashboard"
      );
      const isHttps = window.location.protocol === "https:";
      const hostname = window.location.hostname;
      const domain = getCookieDomain(hostname);
      const usePartitioned = isHttps && isPreviewHostname(hostname);
      const baseCookieOpts = {
        path: "/",
        sameSite: (usePartitioned ? "none" : "lax") as "none" | "lax",
        ...(usePartitioned ? { partitioned: true } : {}),
        ...(domain ? { domain } : {}),
        ...(isHttps ? { secure: true } : {}),
      };

      if (safeNext && safeNext !== "/dashboard") {
        document.cookie = serializeCookieHeader(
          AUTH_NEXT_COOKIE_NAME,
          safeNext,
          { ...baseCookieOpts, maxAge: 600 }
        );
      } else {
        document.cookie = serializeCookieHeader(AUTH_NEXT_COOKIE_NAME, "", {
          ...baseCookieOpts,
          maxAge: 0,
          expires: new Date(0),
        });
      }

      const redirectTo = getOAuthCallbackUrl();
      const isInIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      setPendingOAuthMode(mode);

      if (isInIframe) {
        // Google blocks rendering accounts.google.com inside iframes, and CHIPS
        // partitioned cookies written inside a third-party iframe are isolated from
        // the top-level /auth/callback return hop. Break out to /auth/google first
        // so PKCE verifier cookies are written in the matching top-level context.
        const startUrl = `${window.location.origin.replace(/\/+$/, "")}/auth/google?next=${encodeURIComponent(safeNext)}`;
        try {
          if (window.top) {
            window.top.location.href = startUrl;
            return;
          }
        } catch {
          // Cross-origin frame sandbox blocked top-level navigation.
        }

        submittingRef.current = false;
        setLoading(false);
        onError?.(
          "Google sign-in cannot run inside an embedded preview frame. Open this app in a full browser tab to sign in with Google, or use email and password here."
        );
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) {
        submittingRef.current = false;
        setLoading(false);
        onError?.(error.message || "Unable to connect to Google sign-in.");
      }
      // On success, the browser redirects to Google OAuth.
    } catch (err) {
      submittingRef.current = false;
      setLoading(false);
      onError?.(
        err instanceof Error ? err.message : "Unable to start Google sign-in."
      );
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleAuth}
      disabled={loading || disabled}
      aria-busy={loading}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border-main bg-bg-secondary px-4 text-sm font-medium text-text-main transition-colors hover:border-accent/50 hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span>Connecting to Google...</span>
        </>
      ) : (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0"
          >
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>
            {mode === "signup" ? "Sign up with Google" : "Continue with Google"}
          </span>
        </>
      )}
    </button>
  );
}
