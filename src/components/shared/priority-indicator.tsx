"use client";

import { cn } from "@/lib/utils";
import { getStatusMeta, TONE_DOT } from "@/config/status";
import { useT } from "@/lib/i18n/provider";

export function PriorityIndicator({
  value,
  className,
  showLabel = true,
}: {
  value?: string | null;
  className?: string;
  showLabel?: boolean;
}) {
  const t = useT();
  const meta = getStatusMeta("priority", value);
  if (!meta) return <span className="text-muted-foreground/60 text-xs">—</span>;

  const label = t(meta.labelKey);

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-xs", className)}
      aria-label={showLabel ? undefined : label}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", TONE_DOT[meta.tone])}
      />
      {showLabel && <span className="text-foreground">{label}</span>}
    </span>
  );
}
