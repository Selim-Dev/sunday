"use client";

import { cn } from "@/lib/utils";
import { isOverdue, isDueToday } from "@/lib/format";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";

/** Renders a date, tinted Ember with a dot when overdue, Goldenrod when due today. */
export function OverdueDate({
  value,
  closed = false,
  className,
}: {
  value?: Date | string | number | null;
  closed?: boolean;
  className?: string;
}) {
  const t = useT();
  const fmt = useFormat();
  if (!value) return <span className="text-muted-foreground/60 text-xs">—</span>;

  const overdue = isOverdue(value, closed);
  const dueToday = !overdue && isDueToday(value);
  const statusLabel = overdue
    ? t("common.overdue")
    : dueToday
      ? t("common.dueToday")
      : undefined;

  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-1.5 font-mono text-xs",
        overdue && "text-destructive",
        dueToday && "text-warning",
        !overdue && !dueToday && "text-foreground",
        className,
      )}
      title={statusLabel}
    >
      {overdue && (
        <span aria-hidden="true" className="bg-destructive size-1.5 shrink-0 rounded-full" />
      )}
      {fmt.date(value)}
      {statusLabel && <span className="sr-only">{statusLabel}</span>}
    </span>
  );
}
