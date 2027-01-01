"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { useAuthSession } from "@/components/auth/auth-session-listener";
import { loginAction } from "@/lib/actions/auth";
import { trackLogin } from "@/lib/analytics/ga4";

function getInitialError(urlError: string | null): string | null {
  if (urlError === "oauth_cancelled") {
    return "Google sign-in was cancelled. Click Continue with Google to try again.";
  }
  if (urlError === "pkce_missing") {
    return "Sign-in could not verify your browser session cookie. Please allow cookies for this site, open it in a regular browser tab, and try Continue with Google again.";
  }
  if (urlError === "auth_callback_failed") {
    return "Authentication could not be completed or the link has expired. Please try signing in again.";
  }
  if (urlError === "supabase_not_configured") {
    return "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are not configured yet.";
  }
  if (urlError === "account_suspended") {
    return "This account has been suspended. Contact support for help.";
  }
  return null;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isInitialized, refreshSession } = useAuthSession();
  const next = searchParams.get("next") || "/dashboard";
  const urlError = searchParams.get("error");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(() => getInitialError(urlError));
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [loading, setLoading] = React.useState(false);
  const [redirecting, setRedirecting] = React.useState(false);
  const submittingRef = React.useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || loading || redirecting) return;

    setError(null);
    setFieldErrors({});
    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await loginAction({ email: email.trim(), password, next });
      if (!res.ok) {
        setError(res.error || "Unable to sign in.");
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      trackLogin("email");
      setRedirecting(true);
      await refreshSession();
      const target = res.data?.redirectTo || "/dashboard";
      router.replace(target);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  if (isInitialized && user && !redirecting) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border-main bg-bg-card/85 p-10 text-center shadow-xl shadow-black/20 backdrop-blur-sm">
        <Loader2 className="h-5 w-5 animate-spin text-accent" />
        <p className="text-sm font-medium text-text-main">
          Opening your workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border-main bg-bg-card/85 p-6 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Log in to manage your projects, contributor invitations, and reviews.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {redirecting && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Signed in successfully. Opening your workspace...</span>
        </div>
      )}

      <div className="space-y-4">
        <GoogleAuthButton
          mode="login"
          next={next}
          disabled={loading || redirecting}
          onError={(msg) => setError(msg)}
        />

        <div className="relative flex items-center">
          <div className="flex-1 border-t border-border-subtle" />
          <span className="px-3 text-xs uppercase tracking-wider text-text-subtle">
            or continue with email
          </span>
          <div className="flex-1 border-t border-border-subtle" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="login-email">Email address</Label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.email[0]}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="login-password" className="mb-0">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-accent hover:text-accent-hover"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.password[0]}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={loading || redirecting}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : redirecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Redirecting...
            </>
          ) : (
            <>
              Log In
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div className="space-y-2 border-t border-border-subtle pt-4 text-center text-sm text-text-muted">
        <p>
          New to ProjectFolio?{" "}
          <Link
            href={searchParams.get("next") ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}
            className="font-medium text-accent hover:text-accent-hover"
          >
            Create an account
          </Link>
        </p>
        <p className="text-xs">
          Need a new confirmation link?{" "}
          <Link
            href={
              searchParams.get("next")
                ? `/verify-email?next=${encodeURIComponent(next)}`
                : "/verify-email"
            }
            className="text-accent-sky hover:underline"
          >
            Resend verification email
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-bg-card" />}>
      <LoginFormInner />
    </React.Suspense>
  );
}
