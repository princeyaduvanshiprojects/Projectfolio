"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { forgotPasswordAction } from "@/lib/actions/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const submittingRef = React.useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    setError(null);
    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await forgotPasswordAction({ email: email.trim() });
      if (!res.ok) {
        setError(res.error || "Unable to send reset email.");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error while sending reset link. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 rounded-2xl border border-border-main bg-bg-card/85 p-6 text-center shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-text-main">Check your email</h1>
        <p className="text-sm text-text-muted leading-relaxed">
          We sent a password reset link to <strong className="text-text-main">{email}</strong>.
          Open the link to set a new password. If you don&apos;t see it, check your spam folder.
        </p>
        <div className="flex flex-col gap-2 border-t border-border-subtle pt-4">
          <Button variant="secondary" className="w-full" onClick={() => setSent(false)}>
            Try another email
          </Button>
          <Link href="/login" className="inline-block text-sm font-medium text-accent hover:underline">
            Back to Log In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border-main bg-bg-card/85 p-6 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Enter the email linked to your ProjectFolio account and we&apos;ll send a recovery link.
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="reset-email">Email address</Label>
          <Input
            id="reset-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending link...
            </>
          ) : (
            <>
              <Mail className="h-4 w-4" />
              Send Reset Link
            </>
          )}
        </Button>
      </form>

      <p className="border-t border-border-subtle pt-4 text-center text-sm text-text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
