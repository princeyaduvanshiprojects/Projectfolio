"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useAuthSession } from "@/components/auth/auth-session-listener";
import { resetPasswordAction } from "@/lib/actions/auth";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { refreshSession } = useAuthSession();
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const submittingRef = React.useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || loading || done) return;
    setError(null);
    setFieldErrors({});
    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: ["Passwords do not match"] });
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await resetPasswordAction({ password, confirmPassword });
      if (!res.ok) {
        setError(res.error || "Could not update password.");
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      setDone(true);
      await refreshSession();
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while updating password. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div
        role="status"
        className="space-y-3 rounded-2xl border border-border-main bg-bg-card/85 p-6 text-center shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-text-main">Password updated</h1>
        <p className="text-sm text-text-muted">Redirecting you to your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border-main bg-bg-card/85 p-6 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Choose a new password
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Use at least 8 characters for strong account security.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="space-y-1.5 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Link href="/forgot-password" className="block pl-6 text-xs font-medium underline">
            Request a new reset link
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.password[0]}</p>
          )}
        </div>
        <div>
          <Label htmlFor="confirm-new-password">Confirm new password</Label>
          <Input
            id="confirm-new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
          />
          {fieldErrors.confirmPassword?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.confirmPassword[0]}</p>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            "Update Password"
          )}
        </Button>
      </form>
    </div>
  );
}
