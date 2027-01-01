"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { useAuthSession } from "@/components/auth/auth-session-listener";
import { signUpAction } from "@/lib/actions/auth";
import { trackSignUp } from "@/lib/analytics/ga4";
import { getSafeRedirectPath } from "@/lib/utils";

function SignupFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const safeNext = rawNext ? getSafeRedirectPath(rawNext, "/onboarding") : "/onboarding";
  const hasCustomNext = Boolean(rawNext && safeNext !== "/dashboard" && safeNext !== "/onboarding");
  const { user, isInitialized, refreshSession } = useAuthSession();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [acceptTerms, setAcceptTerms] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [loading, setLoading] = React.useState(false);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const submittingRef = React.useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || loading || Boolean(successMsg)) return;

    setError(null);
    setSuccessMsg(null);
    setFieldErrors({});

    if (password !== confirmPassword) {
      setError("Please fix the highlighted fields.");
      setFieldErrors({ confirmPassword: ["Passwords do not match"] });
      return;
    }

    if (!acceptTerms) {
      setError("Please fix the highlighted fields.");
      setFieldErrors({
        acceptTerms: ["You must accept the terms and community guidelines"],
      });
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await signUpAction({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        acceptTerms,
        next: safeNext,
      });

      if (!res.ok) {
        setError(res.error || "Unable to create account.");
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      trackSignUp("email");

      if (res.data?.needsVerification) {
        setSuccessMsg("Account created! Redirecting to email verification...");
        const verifyParams = new URLSearchParams({ email: email.trim() });
        if (hasCustomNext) verifyParams.set("next", safeNext);
        router.push(`/verify-email?${verifyParams.toString()}`);
      } else {
        setSuccessMsg("Account created! Continuing to onboarding...");
        await refreshSession();
        router.replace(
          hasCustomNext
            ? `/onboarding?next=${encodeURIComponent(safeNext)}`
            : "/onboarding"
        );
        router.refresh();
      }
    } catch {
      setError("Network error while creating your account. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  if (isInitialized && user && !successMsg) {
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
          Join ProjectFolio
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Personal email accounts are welcome — you&apos;ll declare your engineering or tech program in the next step.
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

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="space-y-4">
        <GoogleAuthButton
          mode="signup"
          next={safeNext}
          disabled={loading || Boolean(successMsg)}
          onError={(msg) => setError(msg)}
        />

        <div className="relative flex items-center">
          <div className="flex-1 border-t border-border-subtle" />
          <span className="px-3 text-xs uppercase tracking-wider text-text-subtle">
            or sign up with email
          </span>
          <div className="flex-1 border-t border-border-subtle" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="signup-name">Full name</Label>
          <Input
            id="signup-name"
            type="text"
            required
            autoComplete="name"
            placeholder="Aarav Sharma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.fullName)}
          />
          {fieldErrors.fullName?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.fullName[0]}</p>
          )}
        </div>

        <div>
          <Label htmlFor="signup-email">Email address</Label>
          <Input
            id="signup-email"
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Min. 8 chars"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password?.[0] && (
              <p className="mt-1 text-xs text-error">{fieldErrors.password[0]}</p>
            )}
          </div>
          <div>
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <Input
              id="signup-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
            />
            {fieldErrors.confirmPassword?.[0] && (
              <p className="mt-1 text-xs text-error">{fieldErrors.confirmPassword[0]}</p>
            )}
          </div>
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-text-muted">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border-main accent-accent"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="text-accent hover:underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/guidelines" className="text-accent hover:underline">
                Community Guidelines
              </Link>
              .
            </span>
          </label>
          {fieldErrors.acceptTerms?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.acceptTerms[0]}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={loading || Boolean(successMsg)}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : successMsg ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Redirecting...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="border-t border-border-subtle pt-4 text-center text-sm text-text-muted">
        Already have an account?{" "}
        <Link
          href={hasCustomNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login"}
          className="font-medium text-accent hover:text-accent-hover"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-bg-card" />}>
      <SignupFormInner />
    </React.Suspense>
  );
}
