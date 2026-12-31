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

    // Restore any existing persisted session on mount so expired tokens refresh immediately
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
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

    // Quietly refresh persisted session when user returns to this tab after being away
    function handleVisibilityChange() {
      if (document.visibilityState !== "visible") return;
      supabase.auth.getSession().catch(() => {});
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      subscription.unsubscribe();
    };
  }, [router]);

  const contextValue = React.useMemo(() => state, [state]);

  return (
    <AuthSessionContext.Provider value={contextValue}>
      {children}
    </AuthSessionContext.Provider>
  );
}
