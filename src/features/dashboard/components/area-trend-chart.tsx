"use client";

import { useId } from "react";
import { format, parseISO } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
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
  usePrefersReducedMotion,
} from "./chart-kit";

export type TrendSeries = {
  /** Numeric key on each data row. */
  key: string;
  /** Already-translated series name (tooltip + legend). */
  name: string;
  colorVar: string;
};

/**
 * Gradient area trend over monthly buckets. Rows carry an ISO first-of-month
 * `month` plus one numeric field per series; labels localize client-side so
 * Arabic month names render correctly without shipping a label map.
 */
export function AreaTrendChart({
  data,
  series,
  format: fmtKind = "money",
  height = 260,
  caption,
}: {
  data: Record<string, string | number>[];
  series: TrendSeries[];
  format?: "money" | "number";
  height?: number;
  caption?: string;
}) {
  const t = useT();
  const locale = useLocale();
  const fmt = useFormat();
  const reduced = usePrefersReducedMotion();
  const gradientBase = useId();
  const dfLocale = dateFnsLocale(locale);

  if (!data.length) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{t("common.noResults")}</p>;
  }

  const fmtValue = (n: number) => (fmtKind === "money" ? fmt.moneyCompact(n) : fmt.number(n));
  const monthTick = (m: string) => format(parseISO(m), "MMM", { locale: dfLocale });
  const monthFull = (m: string) => format(parseISO(m), "MMM yyyy", { locale: dfLocale });

  return (
    <div className="space-y-2">
      {series.length > 1 && (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-xs">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ background: s.colorVar }}
              />
              <span className="text-muted-foreground">{s.name}</span>
            </li>
          ))}
        </ul>
      )}

      <ChartLtr>
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              {series.map((s, i) => (
                <linearGradient
                  key={s.key}
                  id={`${gradientBase}-${i}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={s.colorVar} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={s.colorVar} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid stroke={GRID_STROKE} strokeDasharray="0" vertical={false} />
            <XAxis
              dataKey="month"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              tickFormatter={monthTick}
              minTickGap={16}
            />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={(v: number) => fmtValue(v)}
            />
            <Tooltip
              cursor={{ stroke: GRID_STROKE }}
              content={<ChartTooltip />}
              labelFormatter={(l) => monthFull(String(l))}
              formatter={(value) => fmtValue(Number(value))}
            />
            {series.map((s, i) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={s.colorVar}
                strokeWidth={2}
                fill={`url(#${gradientBase}-${i})`}
                isAnimationActive={!reduced}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </ChartLtr>

      {/* Accessible fallback — values are never tooltip-only. */}
      <table className="sr-only">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">{t("common.date")}</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={String(row.month)}>
              <th scope="row">{monthFull(String(row.month))}</th>
              {series.map((s) => (
                <td key={s.key}>{fmtValue(Number(row[s.key] ?? 0))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
