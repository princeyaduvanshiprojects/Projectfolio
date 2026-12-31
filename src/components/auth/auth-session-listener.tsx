"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface AuthSessionContextValue {
  user: User | null;
  session: Session | null;
  isInitialized: boolean;
}

const AuthSessionContext = React.createContext<AuthSessionContextValue>({
  user: null,
  session: null,
  isInitialized: false,
});

export function useAuthSession() {
  return React.useContext(AuthSessionContext);
}

const AUTH_PAGES = new Set(["/login", "/signup"]);

export function AuthSessionListener({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = React.useRef(pathname);
  const lastUserIdRef = React.useRef<string | null | undefined>(undefined);
  const [state, setState] = React.useState<AuthSessionContextValue>(() => ({
    user: null,
    session: null,
    isInitialized: !isSupabaseConfigured(),
  }));

  React.useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    let active = true;

    const syncSession = (session: Session | null, shouldRedirectAuthPage: boolean) => {
      if (!active) return;
      const userId = session?.user?.id ?? null;
      if (lastUserIdRef.current === undefined) {
        lastUserIdRef.current = userId;
      }
      setState({
        user: session?.user ?? null,
        session,
        isInitialized: true,
      });

      if (shouldRedirectAuthPage && userId && AUTH_PAGES.has(pathnameRef.current)) {
        router.replace("/dashboard");
      }
    };

    // Restore any existing persisted session on mount so expired tokens refresh immediately
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        syncSession(session, true);
      })
      .catch(() => {
        if (!active) return;
        setState((prev) => ({ ...prev, isInitialized: true }));
      });

    // Single app-wide listener for sign-in, token refresh, and cross-tab sign-out
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const nextUserId = session?.user?.id ?? null;
      const prevUserId = lastUserIdRef.current;

      setState({
        user: session?.user ?? null,
        session,
        isInitialized: true,
      });

      if (event === "INITIAL_SESSION") {
        lastUserIdRef.current = nextUserId;
        if (nextUserId && AUTH_PAGES.has(pathnameRef.current)) {
          router.replace("/dashboard");
        }
        return;
      }

      if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        lastUserIdRef.current = nextUserId;
        return;
      }

      if (event === "SIGNED_IN" && prevUserId !== nextUserId) {
        lastUserIdRef.current = nextUserId;
        if (AUTH_PAGES.has(pathnameRef.current)) {
          router.replace("/dashboard");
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

    // Quietly refresh persisted session when user returns to this tab after being away,
    // refocuses the window, or restores a tab from browser bfcache.
    function refreshOnReturn() {
      if (document.visibilityState === "hidden") return;
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          syncSession(session, false);
        })
        .catch(() => {});
    }

    document.addEventListener("visibilitychange", refreshOnReturn);
    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", refreshOnReturn);
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
      subscription.unsubscribe();
    };
  }, [router]);

  // Re-verify live cookies whenever navigating client-side to /login or /signup
  // so stale in-memory state after server-side sign-out never triggers a bad redirect.
  React.useEffect(() => {
    if (!isSupabaseConfigured() || !AUTH_PAGES.has(pathname)) return;
    let active = true;
    const supabase = createClient();
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        const userId = session?.user?.id ?? null;
        lastUserIdRef.current = userId;
        setState({
          user: session?.user ?? null,
          session,
          isInitialized: true,
        });
        if (userId) {
          router.replace("/dashboard");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname, router]);

  const contextValue = React.useMemo(() => state, [state]);

  return (
    <AuthSessionContext.Provider value={contextValue}>
      {children}
    </AuthSessionContext.Provider>
  );
}
