"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { cn } from "@/lib/utils";
import { ChartLtr, chartVar, ChartTooltip, usePrefersReducedMotion } from "./chart-kit";

export type DonutSlice = {
  id: string;
  /** Already-translated label. */
  label: string;
  value: number;
  /** Drill-through target — slice + legend row become clickable. */
  href?: string;
};

/**
 * Composition donut with a center total and a value legend. Hues come from the
 * fixed categorical order (never cycled); anything past 8 slices folds into the
 * 8th. Identity is never color-alone: the legend always lists label + value.
 */
export function DonutChart({
  data,
  format: fmtKind = "number",
  centerLabel,
  caption,
  height = 200,
}: {
  data: DonutSlice[];
  format?: "money" | "number";
  /** Already-translated label under the center total, e.g. "Total". */
  centerLabel?: string;
  caption?: string;
  height?: number;
}) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const reduced = usePrefersReducedMotion();

  const rows = data.filter((d) => d.value > 0);
  if (!rows.length) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{t("common.noResults")}</p>;
  }

  const total = rows.reduce((s, r) => s + r.value, 0);
  const fmtValue = (n: number) => (fmtKind === "money" ? fmt.moneyCompact(n) : fmt.number(n));
  const slices = rows.map((r, i) => ({ ...r, fill: chartVar(i) }));

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <ChartLtr className="relative shrink-0" >
        <ResponsiveContainer width={height} height={height}>
          <PieChart>
            <Tooltip content={<ChartTooltip />} formatter={(value) => fmtValue(Number(value))} />
            <Pie
              data={slices}
              dataKey="value"
              nameKey="label"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive={!reduced}
              onClick={(entry: { href?: string }) => {
                if (entry?.href) router.push(entry.href);
              }}
            >
              {slices.map((s) => (
                <Cell
                  key={s.id}
                  fill={s.fill}
                  className={cn(s.href && "cursor-pointer")}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
        >
          <span className="tabular font-mono text-xl leading-none font-semibold">
            {fmtValue(total)}
          </span>
          {centerLabel && (
            <span className="text-muted-foreground mt-1 text-[11px]">{centerLabel}</span>
          )}
        </div>
      </ChartLtr>

      {/* The legend IS the accessible data view: label + value, always visible. */}
      <ul className="w-full min-w-0 flex-1 space-y-1" aria-label={caption}>
        {slices.map((s) => {
          const pct = Math.round((s.value / total) * 100);
          const body = (
            <>
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: s.fill }}
              />
              <span className="text-foreground min-w-0 flex-1 truncate text-sm">{s.label}</span>
              <span className="text-muted-foreground tabular shrink-0 text-xs">{pct}%</span>
              <span className="tabular shrink-0 font-mono text-sm font-medium">
                {fmtValue(s.value)}
              </span>
            </>
          );
          return (
            <li key={s.id}>
              {s.href ? (
                <Link
                  href={s.href}
                  className="hover:bg-hover focus-visible:ring-ring/50 flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors outline-none focus-visible:ring-2"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-2 px-1.5 py-1">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
