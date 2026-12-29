"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-bg-main px-4 text-center space-y-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-error/15 text-error">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-text-main">Something went wrong</h1>
      <p className="max-w-md text-sm text-text-muted">
        We couldn&apos;t load this page right now. Please try again.
      </p>
      <Button onClick={reset}>Try Again</Button>
    </div>
  );
}
