"use client";

import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { useFormat } from "@/components/providers/format-provider";
import { ChartTooltip, TOOLTIP_CURSOR, usePrefersReducedMotion } from "./chart-kit";
import { useReportStrings } from "./dashboard-i18n";

/**
 * KPI vs target. A measure bar sits over qualitative range bands (poor / ok /
 * good) with the target rendered as a ReferenceLine. The value and % of target
 * are always shown as VISIBLE text — the chart is decorative reinforcement.
 */
export function BulletWidget({
  value,
  target,
  max,
  format = "money",
}: {
  value: number;
  target: number;
  /** Upper bound of the scale; defaults to max(value, target) with headroom. */
  max?: number;
  /** How to render the value — a string discriminator (functions cannot cross the RSC boundary). */
  format?: "money" | "number";
}) {
  const s = useReportStrings();
  const fmt = useFormat();
  const reduced = usePrefersReducedMotion();
  const fmtValue = (n: number) => (format === "money" ? fmt.moneyCompact(n) : fmt.number(n));

  const ceiling = max ?? (Math.max(value, target) * 1.15 || 1);
  const pctOfTarget = target ? Math.round((value / target) * 100) : 0;
  const met = value >= target;

  // Qualitative bands behind the measure (stacked, each is a delta segment).
  const poor = ceiling * 0.5;
  const ok = ceiling * 0.8 - poor;
  const good = ceiling - poor - ok;

  const data = [
    {
      name: "kpi",
      band1: poor,
      band2: ok,
      band3: good,
      measure: value,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-foreground tabular font-mono text-2xl leading-none font-semibold">
            {fmtValue(value)}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {s.ofTarget}{" "}
            <span className="text-foreground tabular font-medium">{fmtValue(target)}</span>
          </p>
        </div>
        <span
          className={cn(
            "tabular rounded-full px-2 py-0.5 text-xs font-semibold",
            met
              ? "bg-success/15 text-success"
              : "bg-warning/15 text-amber-ink",
          )}
        >
          {pctOfTarget}% {met ? s.targetMet : s.ofTargetShort}
        </span>
      </div>

      <ResponsiveContainer width="100%" height={56}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 8, bottom: 0, left: 8 }}
          barCategoryGap={0}
        >
          <XAxis type="number" domain={[0, ceiling]} hide />
          <YAxis type="category" dataKey="name" hide />
          <Tooltip cursor={TOOLTIP_CURSOR} content={<ChartTooltip />} />

          {/* Qualitative range bands (subtle, behind the measure) */}
          <Bar dataKey="band1" name={s.bandPoor} stackId="band" barSize={26}>
            <Cell fill="var(--muted-foreground)" fillOpacity={0.16} />
          </Bar>
          <Bar dataKey="band2" name={s.bandOk} stackId="band" barSize={26}>
            <Cell fill="var(--muted-foreground)" fillOpacity={0.1} />
          </Bar>
          <Bar dataKey="band3" name={s.bandGood} stackId="band" barSize={26}>
            <Cell fill="var(--muted-foreground)" fillOpacity={0.05} />
          </Bar>

          {/* The measure bar */}
          <Bar
            dataKey="measure"
            name={s.actual}
            barSize={10}
            radius={[0, 3, 3, 0]}
            isAnimationActive={!reduced}
          >
            <Cell fill={met ? "var(--success)" : "var(--chart-1)"} />
          </Bar>

          {/* Target marker */}
          <ReferenceLine
            x={target}
            stroke="var(--accent)"
            strokeWidth={2}
            ifOverflow="extendDomain"
          />
        </BarChart>
      </ResponsiveContainer>

      <p className="sr-only">
        {s.actual}: {fmtValue(value)}. {s.target}: {fmtValue(target)}.{" "}
        {pctOfTarget}% {s.ofTargetShort}.
      </p>
    </div>
  );
}
