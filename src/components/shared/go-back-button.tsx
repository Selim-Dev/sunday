"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Secondary 404 action — steps back through history. Lives on the midnight
 * surface, so it carries its own outline-on-dark styling rather than the
 * light-surface <Button> variants. The arrow flips automatically under RTL.
 */
export function GoBackButton({ label }: { label: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="text-primary-foreground/85 hover:text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-5 text-sm font-medium transition-colors hover:border-white/25 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:outline-none"
    >
      <ArrowLeft className="size-4 rtl:rotate-180" />
      {label}
    </button>
  );
}
