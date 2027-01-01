"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSafeRedirectPath } from "@/lib/utils";
import {
  consumePendingOAuthMode,
  trackLogin,
  trackSignUp,
  wasRecentAuthEventTracked,
} from "@/lib/analytics/ga4";

interface AuthSessionState {
  user: User | null;
  session: Session | null;
  isInitialized: boolean;
}

interface AuthSessionContextValue extends AuthSessionState {
  refreshSession: () => Promise<Session | null>;
  clearSessionState: () => void;
}

const AuthSessionContext = React.createContext<AuthSessionContextValue>({
  user: null,
  session: null,
  isInitialized: false,
  refreshSession: async () => null,
  clearSessionState: () => {},
});

export function useAuthSession() {
  return React.useContext(AuthSessionContext);
}

const AUTH_PAGES = new Set(["/login", "/signup"]);
const SYNC_ON_NAV_PREFIXES = ["/dashboard", "/onboarding", "/admin"];

function getAuthPageTarget(): string {
  if (typeof window === "undefined") return "/dashboard";
  const next = new URLSearchParams(window.location.search).get("next");
  return getSafeRedirectPath(next, "/dashboard");
}

export function AuthSessionListener({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = React.useRef(pathname);
  const lastUserIdRef = React.useRef<string | null | undefined>(undefined);
  const syncSeqRef = React.useRef(0);
  const mountedRef = React.useRef(true);

  const [state, setState] = React.useState<AuthSessionState>(() => ({
    user: null,
    session: null,
    isInitialized: !isSupabaseConfigured(),
  }));

  React.useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applySession = React.useCallback(
    (
      session: Session | null,
      seq: number,
      shouldRedirectAuthPage: boolean
    ) => {
      if (!mountedRef.current || seq < syncSeqRef.current) return;
      const userId = session?.user?.id ?? null;
      lastUserIdRef.current = userId;
      if (userId) {
        const pendingOAuth = consumePendingOAuthMode();
        if (pendingOAuth === "signup" && !wasRecentAuthEventTracked("sign_up")) {
          trackSignUp("google");
        } else if (pendingOAuth === "login" && !wasRecentAuthEventTracked("login")) {
          trackLogin("google");
        }
      }
      setState({
        user: session?.user ?? null,
        session,
        isInitialized: true,
      });

      if (
        shouldRedirectAuthPage &&
        userId &&
        AUTH_PAGES.has(pathnameRef.current)
      ) {
        router.replace(getAuthPageTarget());
      }
    },
    [router]
  );

  const refreshSession = React.useCallback(async (): Promise<Session | null> => {
    if (!isSupabaseConfigured()) return null;
    const seq = ++syncSeqRef.current;
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      applySession(session, seq, false);
      return session;
    } catch {
      if (mountedRef.current && seq >= syncSeqRef.current) {
        setState((prev) => ({ ...prev, isInitialized: true }));
      }
      return null;
    }
  }, [applySession]);

  const clearSessionState = React.useCallback(() => {
    syncSeqRef.current += 1;
    lastUserIdRef.current = null;
    setState({
      user: null,
      session: null,
      isInitialized: true,
    });
  }, []);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();

    // Restore any existing persisted session on mount so expired tokens refresh immediately
    const initialSeq = ++syncSeqRef.current;
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        applySession(session, initialSeq, true);
      })
      .catch(() => {
        if (!mountedRef.current || initialSeq < syncSeqRef.current) return;
        setState((prev) => ({ ...prev, isInitialized: true }));
      });

    // Single app-wide listener for sign-in, token refresh, and cross-tab sign-out
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mountedRef.current) return;
      syncSeqRef.current += 1;
      const nextUserId = session?.user?.id ?? null;
      const prevUserId = lastUserIdRef.current;

      setState({
        user: session?.user ?? null,
        session,
        isInitialized: true,
      });

      if (event === "INITIAL_SESSION") {
        lastUserIdRef.current = nextUserId;
        if (nextUserId) {
          const pendingOAuth = consumePendingOAuthMode();
          if (pendingOAuth === "signup" && !wasRecentAuthEventTracked("sign_up")) {
            trackSignUp("google");
          } else if (pendingOAuth === "login" && !wasRecentAuthEventTracked("login")) {
            trackLogin("google");
          }
        }
        if (nextUserId && AUTH_PAGES.has(pathnameRef.current)) {
          router.replace(getAuthPageTarget());
        }
        return;
      }

      if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        lastUserIdRef.current = nextUserId;
        return;
      }

      if (event === "SIGNED_IN" && prevUserId !== nextUserId) {
        lastUserIdRef.current = nextUserId;
        if (nextUserId) {
          const pendingOAuth = consumePendingOAuthMode();
          if (pendingOAuth === "signup" && !wasRecentAuthEventTracked("sign_up")) {
            trackSignUp("google");
          } else if (pendingOAuth === "login" && !wasRecentAuthEventTracked("login")) {
            trackLogin("google");
          }
        }
        if (AUTH_PAGES.has(pathnameRef.current)) {
          router.replace(getAuthPageTarget());
        } else {
          router.refresh();
        }
        return;
      }

      if (event === "SIGNED_OUT" && prevUserId !== null) {
        lastUserIdRef.current = null;
        router.refresh();
      }
    });

    // Quietly refresh persisted session when user returns to this tab, refocuses
    // the window, or restores a tab from browser bfcache.
    function refreshOnReturn() {
      if (document.visibilityState === "hidden") return;
      const seq = ++syncSeqRef.current;
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          applySession(session, seq, false);
        })
        .catch(() => {});
    }

    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);

    return () => {
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
      subscription.unsubscribe();
    };
  }, [applySession, router]);

  // Re-verify live cookies on navigation to auth or protected routes (and on return
  // to home after logout) so client state stays synced with Server Actions.
  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const isAuthPage = AUTH_PAGES.has(pathname);
    const isWorkspaceRoute = SYNC_ON_NAV_PREFIXES.some((p) =>
      pathname.startsWith(p)
    );
    const shouldSyncHome = pathname === "/" && lastUserIdRef.current !== null;
    if (!isAuthPage && !isWorkspaceRoute && !shouldSyncHome) return;

    const seq = ++syncSeqRef.current;
    const supabase = createClient();
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        applySession(session, seq, isAuthPage);
      })
      .catch(() => {});
  }, [applySession, pathname]);

  const contextValue = React.useMemo<AuthSessionContextValue>(
    () => ({
      ...state,
      refreshSession,
      clearSessionState,
    }),
    [clearSessionState, refreshSession, state]
  );

  return (
    <AuthSessionContext.Provider value={contextValue}>
      {children}
    </AuthSessionContext.Provider>
  );
}
