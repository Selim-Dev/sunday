"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { cn } from "@/lib/utils";
import {
  AXIS_TICK,
  ChartLtr,
  chartVar,
  ChartTooltip,
  TOOLTIP_CURSOR,
  usePrefersReducedMotion,
} from "./chart-kit";
import { useReportStrings } from "./dashboard-i18n";

export type FunnelStage = { label: string; count: number };

type FunnelRow = FunnelStage & {
  pct: number;
  dropOff: number;
  fill: string;
  isBiggestDrop: boolean;
};

function buildRows(stages: FunnelStage[]): FunnelRow[] {
  const top = stages[0]?.count ?? 0;
  let biggestDrop = -1;
  let biggestIdx = -1;
  stages.forEach((s, i) => {
    if (i === 0) return;
    const prev = stages[i - 1].count;
    const drop = prev - s.count;
    if (drop > biggestDrop) {
      biggestDrop = drop;
      biggestIdx = i;
    }
  });

  return stages.map((s, i) => {
    const prev = i === 0 ? s.count : stages[i - 1].count;
    const dropOff = i === 0 || prev === 0 ? 0 : Math.round(((prev - s.count) / prev) * 100);
    return {
      ...s,
      pct: top ? Math.round((s.count / top) * 100) : 0,
      dropOff,
      fill: chartVar(i),
      isBiggestDrop: i === biggestIdx,
    };
  });
}

export function FunnelWidget({ stages }: { stages: FunnelStage[] }) {
  const t = useT();
  const s = useReportStrings();
  const fmt = useFormat();
  const reduced = usePrefersReducedMotion();
  const [showTable, setShowTable] = React.useState(false);
  const tableId = React.useId();

  if (!stages.length || stages.every((s) => s.count === 0)) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">{t("common.noResults")}</p>
    );
  }

  const rows = buildRows(stages);
  const overall = rows[0].count ? Math.round((rows[rows.length - 1].count / rows[0].count) * 100) : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs">
          <span className="text-foreground tabular font-semibold">{overall}%</span>{" "}
          {s.endToEndConversion}
        </p>
        <button
          type="button"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((v) => !v)}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring cursor-pointer rounded-md px-1.5 py-0.5 text-xs font-medium underline-offset-2 transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          {showTable ? s.hideData : s.showData}
        </button>
      </div>

      <ChartLtr>
      <ResponsiveContainer width="100%" height={Math.max(180, rows.length * 46)}>
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
          barCategoryGap="22%"
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="label"
            width={120}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            interval={0}
          />
          <Tooltip cursor={TOOLTIP_CURSOR} content={<ChartTooltip />} />
          <Bar
            dataKey="count"
            name={s.count}
            radius={[0, 4, 4, 0]}
            isAnimationActive={!reduced}
          >
            {rows.map((r, i) => (
              <Cell key={i} fill={r.fill} fillOpacity={r.isBiggestDrop ? 1 : 0.85} />
            ))}
            <LabelList
              dataKey="count"
              position="insideRight"
              fill="var(--surface-overlay)"
              fontSize={11}
              fontWeight={600}
              formatter={(v: React.ReactNode) => fmt.number(Number(v))}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      </ChartLtr>

      {/* Accessible text fallback — never tooltip-only. Visible when toggled,
          and always exposed to assistive tech. */}
      <ol
        id={tableId}
        className={cn(
          "border-border divide-border divide-y rounded-md border text-sm",
          showTable ? "block" : "sr-only",
        )}
      >
        {rows.map((r) => (
          <li
            key={r.label}
            className="flex items-center justify-between gap-3 px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ background: r.fill }}
              />
              <span className="truncate">{r.label}</span>
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <span className="tabular font-medium">{fmt.number(r.count)}</span>
              <span className="text-muted-foreground tabular w-10 text-end">{r.pct}%</span>
              {r.dropOff > 0 ? (
                <span
                  className={cn(
                    "tabular w-20 text-end text-xs",
                    r.isBiggestDrop ? "text-destructive font-semibold" : "text-muted-foreground",
                  )}
                >
                  {s.dropOff} {r.dropOff}%
                </span>
              ) : (
                <span className="w-20" aria-hidden="true" />
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
