"use client";

import { cn } from "@/lib/utils";
import { getStatusMeta, TONE_CLASS } from "@/config/status";
import { useT } from "@/lib/i18n/provider";
import { useLabelOverrides } from "@/components/providers/label-provider";

export function StatusBadge({
  entity,
  value,
  className,
}: {
  entity: string;
  value?: string | null;
  className?: string;
}) {
  const t = useT();
  const overrides = useLabelOverrides();
  const meta = getStatusMeta(entity, value);

  if (!meta) {
    return value ? (
      <span className={cn("text-muted-foreground text-xs", className)}>{value}</span>
    ) : (
      <span className="text-muted-foreground/60 text-xs">—</span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors duration-150",
        TONE_CLASS[meta.tone],
        className,
      )}
    >
      {overrides[meta.labelKey] ?? t(meta.labelKey)}
    </span>
  );
}
