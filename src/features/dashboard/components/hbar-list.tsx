import Link from "next/link";
import { cn } from "@/lib/utils";

export type HBarRow = {
  id: string;
  /** Already-translated label. */
  label: string;
  value: number;
  /** Already-formatted display value (money or number). */
  valueLabel: string;
  /** Optional secondary display value (e.g. deal count). */
  hint?: string;
  /** CSS color for the fill, e.g. "var(--chart-1)". */
  colorVar?: string;
  /** Drill-through target — the whole row becomes a link. */
  href?: string;
};

/**
 * Horizontal token-bar list — the single replacement for every hand-rolled CSS
 * bar in the old dashboard/reports. Direct labels + visible values mean the
 * data is never color-only; rows drill through when `href` is provided.
 */
export function HBarList({ rows, className }: { rows: HBarRow[]; className?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);

  return (
    <ul className={cn("space-y-2.5", className)}>
      {rows.map((r) => {
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-foreground truncate text-sm">{r.label}</span>
              <span className="flex shrink-0 items-baseline gap-2">
                {r.hint && <span className="text-muted-foreground text-xs">{r.hint}</span>}
                <span className="tabular font-mono text-sm font-medium">{r.valueLabel}</span>
              </span>
            </div>
            <div className="bg-surface-sunken relative h-1.5 overflow-hidden rounded-full">
              <div
                aria-hidden="true"
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${Math.max(2, (r.value / max) * 100)}%`,
                  background: r.colorVar ?? "var(--chart-1)",
                }}
              />
            </div>
          </>
        );
        return (
          <li key={r.id}>
            {r.href ? (
              <Link
                href={r.href}
                className="hover:bg-hover focus-visible:ring-ring/50 -mx-2 block space-y-1.5 rounded-lg px-2 py-1.5 transition-colors outline-none focus-visible:ring-2"
              >
                {body}
              </Link>
            ) : (
              <div className="space-y-1.5 py-1.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
