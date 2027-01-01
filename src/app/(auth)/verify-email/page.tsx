"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { resendVerificationEmailAction } from "@/lib/actions/auth";
import { getSafeRedirectPath } from "@/lib/utils";

function VerifyEmailInner() {
  const params = useSearchParams();
  const initialEmail = params.get("email") || "";
  const rawNext = params.get("next");
  const safeNext = rawNext ? getSafeRedirectPath(rawNext, "/onboarding") : undefined;
  const [email, setEmail] = React.useState(initialEmail);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sentMsg, setSentMsg] = React.useState<string | null>(null);
  const [cooldown, setCooldown] = React.useState(0);
  const submittingRef = React.useRef(false);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || loading || cooldown > 0) return;
    setError(null);
    setSentMsg(null);
    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await resendVerificationEmailAction({
        email: email.trim(),
        next: safeNext,
      });
      if (!res.ok) {
        setError(res.error || "Could not resend verification email.");
        return;
      }

      setSentMsg("A fresh confirmation link has been sent to your inbox.");
      setCooldown(60);
    } catch {
      setError("Network error while sending email. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border-main bg-bg-card/85 p-6 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
      <div className="text-center space-y-3">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-sky/15 text-accent-sky">
          <MailCheck className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Verify your email
          </h1>
          <p className="text-sm text-text-muted leading-relaxed">
            We sent a verification link{" "}
            {initialEmail ? (
              <>
                to <strong className="text-text-main">{initialEmail}</strong>
              </>
            ) : (
              "to your inbox"
            )}
            . Click the link to confirm your email and continue to academic eligibility onboarding.
          </p>
        </div>
      </div>

      <p className="rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs text-text-muted text-center">
        Didn&apos;t receive it? Check your spam folder or resend a fresh confirmation link below.
      </p>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {sentMsg && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{sentMsg}</span>
        </div>
      )}

      <form onSubmit={handleResend} className="space-y-3">
        <div>
          <Label htmlFor="resend-email">Email address</Label>
          <Input
            id="resend-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          className="w-full"
          disabled={loading || cooldown > 0}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending confirmation...
            </>
          ) : cooldown > 0 ? (
            <>
              <RefreshCw className="h-4 w-4" />
              Resend available in {cooldown}s
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              Resend Verification Email
            </>
          )}
        </Button>
      </form>

      <div className="flex flex-col gap-2 border-t border-border-subtle pt-4">
        <Link
          href={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login"}
          className={buttonClasses("primary", "md", "w-full")}
        >
          Go to Log In
        </Link>
        <Link href="/" className={buttonClasses("ghost", "sm", "w-full")}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-bg-card" />}>
      <VerifyEmailInner />
    </React.Suspense>
  );
}
