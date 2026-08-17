"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { useT } from "@/lib/i18n/provider";
import { getStatusMeta, type Tone } from "@/config/status";
import { useFormat } from "@/components/providers/format-provider";
import {
  AXIS_TICK,
  ChartLtr,
  ChartTooltip,
  TOOLTIP_CURSOR,
  usePrefersReducedMotion,
} from "./chart-kit";
import { useReportStrings } from "./dashboard-i18n";

const TONE_VAR: Record<Tone, string> = {
  sky: "var(--info)",
  goldenrod: "var(--warning)",
  sage: "var(--success)",
  ember: "var(--destructive)",
  steel: "var(--muted-foreground)",
  amber: "var(--accent)",
  verdant: "var(--success)",
  midnight: "var(--primary)",
};

/** Drill-through targets, keyed by a string discriminator (RSC-safe). */
const DRILL_HREF: Record<string, (key: string) => string> = {
  "lead-status": (key) => `/leads?status=${encodeURIComponent(key)}`,
  "opportunity-stage": (key) => `/opportunities?stage=${encodeURIComponent(key)}`,
};

export function BarWidget({
  entity,
  data,
  caption,
  drill,
}: {
  entity: string;
  data: { key: string; count: number }[];
  /** Accessible caption describing the chart, e.g. "Leads by status". */
  caption?: string;
  /** Makes bars clickable, navigating to the matching filtered list view. */
  drill?: "lead-status" | "opportunity-stage";
}) {
  const t = useT();
  const rs = useReportStrings();
  const fmt = useFormat();
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const toHref = drill ? DRILL_HREF[drill] : undefined;
  const rows = data.map((d) => {
    const meta = getStatusMeta(entity, d.key);
    return {
      key: d.key,
      label: meta ? t(meta.labelKey) : d.key,
      count: d.count,
      fill: meta ? TONE_VAR[meta.tone] : "var(--muted-foreground)",
      href: toHref?.(d.key),
    };
  });

  if (!rows.length) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{t("common.noResults")}</p>;
  }

  return (
    <>
      <ChartLtr>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
            <XAxis
              dataKey="label"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              interval={0}
            />
            <Tooltip cursor={TOOLTIP_CURSOR} content={<ChartTooltip />} />
            <Bar
              dataKey="count"
              name={rs.count}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!reduced}
              onClick={(entry: { href?: string }) => {
                if (entry?.href) router.push(entry.href);
              }}
            >
              {rows.map((r, i) => (
                <Cell key={i} fill={r.fill} className={r.href ? "cursor-pointer" : undefined} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartLtr>

      {/* Accessible fallback — values are never tooltip-only, and drill-through
          targets stay keyboard-reachable as real links. */}
      <table className="sr-only">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">{t("common.status")}</th>
            <th scope="col">{rs.count}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">
                {r.href ? <a href={r.href}>{r.label}</a> : r.label}
              </th>
              <td>{fmt.number(r.count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
