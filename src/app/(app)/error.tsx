"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Branded error boundary for the authenticated app. Replaces Next's bare
 * "This page couldn't load" fallback with a recoverable, on-brand screen.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app error boundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
        <AlertTriangle className="size-6" />
      </div>
      <div className="space-y-1.5">
        <h1 className="font-display text-foreground text-xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground max-w-sm text-sm">
          We hit an unexpected error loading this screen. Try again, or head back to your dashboard.
        </p>
        {error.digest && (
          <p className="text-muted-foreground/70 pt-1 font-mono text-[11px]">Reference: {error.digest}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={reset}>
          <RefreshCw className="size-4" />
          Try again
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/dashboard" />}>
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}
