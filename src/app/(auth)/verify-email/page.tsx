"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

function VerifyEmailInner() {
  const params = useSearchParams();
  const email = params.get("email");

  return (
    <div className="space-y-5 rounded-xl border border-border-main bg-bg-card p-6 sm:p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-sky/15 text-accent-sky">
        <MailCheck className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-text-main">Verify your email</h1>
        <p className="text-sm text-text-muted leading-relaxed">
          We sent a verification link{" "}
          {email ? (
            <>
              to <strong className="text-text-main">{email}</strong>
            </>
          ) : (
            "to your inbox"
          )}
          . Click the link to confirm your email and continue to academic eligibility onboarding.
        </p>
      </div>
      <p className="rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs text-text-muted">
        Note: Email verification confirms mailbox ownership. You&apos;ll declare your engineering/tech program during onboarding.
      </p>
      <div className="flex flex-col gap-2 pt-2">
        <Link href="/login" className={buttonClasses("primary", "md", "w-full")}>
          Go to Login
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
    <React.Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-bg-card" />}>
      <VerifyEmailInner />
    </React.Suspense>
  );
}
