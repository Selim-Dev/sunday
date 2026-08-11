"use client";

import * as React from "react";
import type { TooltipContentProps } from "recharts";
import { useFormat } from "@/components/providers/format-provider";

/**
 * Shared chart primitives for the dashboard analytics surfaces.
 * Every chart is token-themed (fill/stroke via --chart-1..5, axes via
 * --muted-foreground, grid via --border) so light/dark parity is free, and
 * each ships an accessible text fallback so a value is never tooltip-only.
 */

/** Axis / grid token styling shared by every chart. */
export const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" } as const;
export const GRID_STROKE = "var(--border)";

/**
 * Ordered categorical palette mapped to the design-system chart tokens.
 * 8 fixed slots assigned in sequence (slot order is the CVD-safety mechanism);
 * a 9th series folds into "Other" — never a generated hue.
 */
export const CHART_VARS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
] as const;

export function chartVar(index: number): string {
  return CHART_VARS[index % CHART_VARS.length];
}

/**
 * Plot areas stay LTR even under RTL locales — numeric/time axes read
 * left-to-right universally; the labels AROUND the chart follow the document
 * direction. Wrap every Recharts ResponsiveContainer in this island.
 */
export function ChartLtr({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div dir="ltr" className={className}>
      {children}
    </div>
  );
}

/**
 * Respects the user's reduced-motion preference. Recharts animations are
 * disabled when true (the global CSS guard only covers CSS transitions, not
 * Recharts' JS-driven animation), keeping the surface calm and accessible.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return reduced;
}

/**
 * Token-themed Recharts tooltip. Recharts injects the `<Tooltip>` element's
 * `formatter`/`labelFormatter` into custom content as props but does NOT apply
 * them (that is the default renderer's job) — so we apply them here, keeping the
 * hover value in lockstep with the axis/KPI formatting (e.g. compact currency).
 * Without a formatter the value falls back to a plain localized number.
 */
export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
}: Partial<TooltipContentProps<number, string>>) {
  const fmt = useFormat();
  if (!active || !payload?.length) return null;
  const heading = labelFormatter && label != null ? labelFormatter(label, payload) : label;
  return (
    <div className="bg-surface-overlay border-border text-foreground rounded-md border px-3 py-2 text-xs shadow-md">
      {heading != null && heading !== "" && (
        <p className="text-muted-foreground mb-1 font-medium">{heading}</p>
      )}
      <ul className="space-y-0.5">
        {payload.map((p, i) => {
          const formatted = formatter
            ? formatter(p.value as number, p.name as string, p, i, payload)
            : typeof p.value === "number"
              ? fmt.number(p.value)
              : p.value;
          const value = Array.isArray(formatted) ? formatted[0] : formatted;
          return (
            <li key={i} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ background: (p.color as string) ?? "var(--muted-foreground)" }}
              />
              <span className="text-muted-foreground">{p.name}</span>
              <span className="tabular ms-auto font-medium">{value}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Common props applied to every Recharts tooltip in the dashboard. */
export const TOOLTIP_CURSOR = { fill: "var(--hover)" } as const;
