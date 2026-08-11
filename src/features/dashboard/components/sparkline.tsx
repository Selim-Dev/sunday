"use client";

import { useId } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ChartLtr, usePrefersReducedMotion } from "./chart-kit";

/**
 * Tiny trend hint for KPI cards — no axes, no tooltip (the card shows the
 * headline number; the trend shape is reinforcement, values live in /reports).
 */
export function Sparkline({
  data,
  colorVar = "var(--chart-1)",
  height = 36,
}: {
  data: number[];
  colorVar?: string;
  height?: number;
}) {
  const id = useId();
  const reduced = usePrefersReducedMotion();
  if (data.length < 2 || data.every((v) => v === 0)) return null;
  const rows = data.map((v, i) => ({ i, v }));

  return (
    <ChartLtr aria-hidden="true">
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={rows} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorVar} stopOpacity={0.28} />
              <stop offset="100%" stopColor={colorVar} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={colorVar}
            strokeWidth={2}
            fill={`url(#${id})`}
            isAnimationActive={!reduced}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartLtr>
  );
}
