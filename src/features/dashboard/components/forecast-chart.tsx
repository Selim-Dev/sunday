"use client";

import { format, parseISO } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale, useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { dateFnsLocale } from "@/features/goals/period";
import {
  AXIS_TICK,
  ChartLtr,
  ChartTooltip,
  GRID_STROKE,
  TOOLTIP_CURSOR,
  usePrefersReducedMotion,
} from "./chart-kit";
import { useReportStrings } from "./dashboard-i18n";

export type ForecastRow = {
  /** ISO first-of-month, or the special "overdue" / "later" buckets. */
  month: string;
  rawValue: number;
  weightedValue: number;
  count: number;
};

/**
 * Open pipeline by expected close month: full value as a muted backdrop, the
 * probability-weighted value as the emphasis series. The "overdue" bucket wears
 * destructive — those deals have slipped their close date.
 */
export function ForecastChart({
  data,
  height = 240,
  caption,
}: {
  data: ForecastRow[];
  height?: number;
  caption?: string;
}) {
  const t = useT();
  const rs = useReportStrings();
  const locale = useLocale();
  const fmt = useFormat();
  const reduced = usePrefersReducedMotion();
  const dfLocale = dateFnsLocale(locale);

  if (!data.length) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{t("common.noResults")}</p>;
  }

  const bucketLabel = (m: string) =>
    m === "overdue"
      ? rs.forecastOverdue
      : m === "later"
        ? rs.forecastLater
        : format(parseISO(m), "MMM", { locale: dfLocale });

  const rows = data.map((r) => ({ ...r, label: bucketLabel(r.month) }));
  const legend = [
    { name: rs.rawPipeline, colorVar: "var(--chart-8)", muted: true },
    { name: rs.weightedLabel, colorVar: "var(--chart-1)", muted: false },
  ];

  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {legend.map((s) => (
          <li key={s.name} className="flex items-center gap-1.5 text-xs">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ background: s.colorVar, opacity: s.muted ? 0.4 : 1 }}
            />
            <span className="text-muted-foreground">{s.name}</span>
          </li>
        ))}
      </ul>

      <ChartLtr>
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={0} />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={(v: number) => fmt.moneyCompact(v)}
            />
            <Tooltip
              cursor={TOOLTIP_CURSOR}
              content={<ChartTooltip />}
              formatter={(value) => fmt.moneyCompact(Number(value))}
            />
            <Bar
              dataKey="rawValue"
              name={rs.rawPipeline}
              fill="var(--chart-8)"
              fillOpacity={0.3}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!reduced}
            />
            <Bar
              dataKey="weightedValue"
              name={rs.weightedLabel}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!reduced}
            >
              {rows.map((r) => (
                <Cell
                  key={r.month}
                  fill={r.month === "overdue" ? "var(--destructive)" : "var(--chart-1)"}
                  fillOpacity={r.month === "overdue" ? 0.75 : 1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartLtr>

      {/* Accessible fallback — values are never tooltip-only. */}
      <table className="sr-only">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">{t("common.date")}</th>
            <th scope="col">{rs.rawPipeline}</th>
            <th scope="col">{rs.weightedLabel}</th>
            <th scope="col">{rs.count}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.month}>
              <th scope="row">{r.label}</th>
              <td>{fmt.moneyCompact(r.rawValue)}</td>
              <td>{fmt.moneyCompact(r.weightedValue)}</td>
              <td>{fmt.number(r.count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
