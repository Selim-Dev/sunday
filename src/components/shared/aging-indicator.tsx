"use client";

import { differenceInCalendarDays } from "date-fns";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";

/** Days-since indicator (days in stage / days since last activity), color-coded by threshold. */
export function AgingIndicator({
  since,
  warnDays = 14,
  dangerDays = 30,
  suffix = "d",
  idleLabel,
}: {
  since?: string | Date | null;
  warnDays?: number;
  dangerDays?: number;
  suffix?: string;
  idleLabel?: string;
}) {
  const t = useT();
  if (!since) return <span className="text-muted-foreground/60">—</span>;
  const days = differenceInCalendarDays(new Date(), new Date(since));
  if (Number.isNaN(days)) return <span className="text-muted-foreground/60">—</span>;

  const tone =
    days >= dangerDays ? "text-destructive" : days >= warnDays ? "text-warning" : "text-foreground";
  const severityLabel =
    days >= dangerDays || days >= warnDays ? t("common.overdue") : undefined;

  return (
    <span className={cn("tabular font-mono text-sm", tone)} title={severityLabel}>
      {days}
      {suffix}
      {severityLabel && <span className="sr-only"> {severityLabel}</span>}
      {idleLabel && <span className="text-muted-foreground ms-1 font-sans text-xs">{idleLabel}</span>}
    </span>
  );
}
