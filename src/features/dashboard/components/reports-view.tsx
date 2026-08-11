import {
  Activity as ActivityIcon,
  BarChart3,
  Briefcase,
  CalendarRange,
  Filter,
  Goal as GoalIcon,
  PieChart as PieChartIcon,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { getFormat } from "@/server/format";
import { getDictionary, getLocale } from "@/lib/i18n";
import { humanize } from "@/lib/humanize";
import { dateFnsLocale } from "@/features/goals/period";
import { OPPORTUNITY_STAGES } from "@/lib/enums";
import { cn } from "@/lib/utils";
import type { ReportsData } from "../api/reports";
import { getReportStrings } from "./dashboard-i18n";
import { AreaTrendChart } from "./area-trend-chart";
import { BarWidget } from "./bar-widget";
import { ChartCard } from "./chart-card";
import { DonutChart, type DonutSlice } from "./donut-chart";
import { ForecastChart } from "./forecast-chart";
import { FunnelWidget } from "./funnel-widget";
import { HBarList } from "./hbar-list";
import { KpiCard } from "./kpi-card";
import { ReportTabs } from "./report-tabs";
import { RepPerformanceTable, type RepTableRow } from "./rep-performance-table";

/**
 * /reports — the analytics studio. An async RSC: all data arrives resolved,
 * every section renders on the server, and the client ReportTabs only switches
 * between the pre-rendered sections (instant, URL-synced).
 */
export async function ReportsView({ data }: { data: ReportsData }) {
  const locale = await getLocale();
  const fmt = await getFormat();
  const dict = getDictionary(locale);
  const rs = getReportStrings(locale);
  const dfLocale = dateFnsLocale(locale);
  const { snapshot, windowed, deltas, trend, attainment } = data;

  const deltaCaption =
    data.period === "month"
      ? rs.vsPrevMonth
      : data.period === "quarter"
        ? rs.vsPrevQuarter
        : data.period === "year"
          ? rs.vsPrevYear
          : rs.vsPrevPeriod;

  const windowCaption =
    data.period === "custom" && data.window
      ? `${format(parseISO(data.window.start), "d MMM yyyy", { locale: dfLocale })} – ${format(
          parseISO(data.window.end),
          "d MMM yyyy",
          { locale: dfLocale },
        )}`
      : data.period === "month"
        ? rs.periodMonth
        : data.period === "quarter"
          ? rs.periodQuarter
          : data.period === "year"
            ? rs.periodYear
            : rs.periodAll;

  const wl = windowed.winLoss;

  /* ── Overview ──────────────────────────────────────────────────────── */

  const overview = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={rs.wonInPeriod}
          value={fmt.moneyCompact(wl.wonValue)}
          accent
          hint={rs.opportunitiesCount.replace("{n}", fmt.number(wl.wonCount))}
          delta={
            deltas
              ? { deltaPct: deltas.wonValue.deltaPct, caption: deltaCaption, newLabel: rs.deltaNew }
              : undefined
          }
          spark={trend.map((p) => p.wonValue)}
          sparkColorVar="var(--chart-1)"
        />
        <KpiCard
          label={rs.avgDealSize}
          value={windowed.avgDealSize === null ? "—" : fmt.moneyCompact(windowed.avgDealSize)}
        />
        <KpiCard
          label={rs.winRate}
          value={`${wl.winRate}%`}
          hint={rs.wonLossLabel
            .replace("{won}", fmt.number(wl.wonCount))
            .replace("{lost}", fmt.number(wl.lostCount))}
        />
        <KpiCard
          label={rs.salesCycle}
          value={
            windowed.avgSalesCycleDays === null
              ? "—"
              : `${fmt.number(windowed.avgSalesCycleDays)} ${rs.daysUnit}`
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title={rs.revenueTrend}
          caption={rs.trailing12m}
          icon={<TrendingUp className="size-4" strokeWidth={1.75} />}
          className="lg:col-span-2"
        >
          <AreaTrendChart
            data={trend.map((p) => ({
              month: p.month,
              wonValue: p.wonValue,
              pipelineCreatedValue: p.pipelineCreatedValue,
            }))}
            series={[
              { key: "wonValue", name: rs.wonInPeriod, colorVar: "var(--chart-1)" },
              { key: "pipelineCreatedValue", name: rs.pipelineCreated, colorVar: "var(--chart-2)" },
            ]}
            format="money"
            height={264}
            caption={rs.revenueTrend}
          />
        </ChartCard>

        <ChartCard
          title={rs.forecastByMonth}
          caption={`${rs.openPipeline}: ${fmt.moneyCompact(snapshot.pipelineValue)}`}
          icon={<CalendarRange className="size-4" strokeWidth={1.75} />}
        >
          <ForecastChart
            data={snapshot.forecastByMonth}
            height={240}
            caption={rs.forecastByMonth}
          />
        </ChartCard>
      </div>

      {attainment && (
        <ChartCard
          title={rs.quotaAttainment}
          caption={windowCaption}
          icon={<GoalIcon className="size-4" strokeWidth={1.75} />}
          action={{ href: "/goals", label: rs.viewAll }}
          bodyClassName="p-3"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: dict.goals.summaryGoals, v: fmt.number(attainment.summary.totalGoals) },
              { k: dict.goals.summaryOnTrack, v: fmt.number(attainment.summary.onTrack) },
              { k: dict.goals.summaryBehind, v: fmt.number(attainment.summary.behind) },
              {
                k: dict.goals.summaryAvgAttainment,
                v: `${attainment.summary.avgAttainmentPct}%`,
                accent: true,
              },
            ].map((m) => (
              <div key={m.k} className="border-border/60 bg-surface-sunken rounded-lg border p-3">
                <p className="text-muted-foreground text-[11px] font-medium">{m.k}</p>
                <p
                  className={cn(
                    "tabular mt-0.5 font-mono text-lg font-semibold",
                    m.accent ? "text-accent" : "text-foreground",
                  )}
                >
                  {m.v}
                </p>
              </div>
            ))}
          </div>
        </ChartCard>
      )}
    </div>
  );

  /* ── Pipeline ──────────────────────────────────────────────────────── */

  // Open stages only, in funnel order — won/lost live in the "Won vs lost" card
  // and would dwarf the open pipeline if charted alongside it.
  const STAGE_ORDER = new Map(OPPORTUNITY_STAGES.map((s, i) => [s, i] as [string, number]));
  const openStageBars = snapshot.pipelineByStage
    .filter((d) => d.key !== "won" && d.key !== "lost")
    .sort((a, b) => (STAGE_ORDER.get(a.key) ?? 99) - (STAGE_ORDER.get(b.key) ?? 99))
    .map((d) => ({ key: d.key, count: d.count }));

  const lostSlices: DonutSlice[] = windowed.lostReasons.map((r) => ({
    id: r.reason,
    label: r.reason === "unspecified" ? rs.unspecified : r.reason,
    value: r.count,
  }));

  const pipeline = (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={rs.pipelineByStage}
          icon={<Briefcase className="size-4" strokeWidth={1.75} />}
          action={{ href: "/opportunities", label: rs.viewAll }}
        >
          <BarWidget
            entity="opportunity"
            data={openStageBars}
            caption={rs.pipelineByStage}
            drill="opportunity-stage"
          />
        </ChartCard>

        <ChartCard
          title={rs.wonVsLost}
          caption={windowCaption}
          icon={<BarChart3 className="size-4" strokeWidth={1.75} />}
        >
          <div className="grid h-full grid-cols-2 content-center gap-3">
            <div className="border-border/60 bg-surface-sunken flex flex-col justify-center rounded-lg border p-4">
              <p className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
                <TrendingUp aria-hidden="true" className="text-success size-3.5" />
                {rs.won}
              </p>
              <p className="text-success tabular mt-1.5 font-mono text-2xl font-semibold">
                {fmt.moneyCompact(wl.wonValue)}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {rs.opportunitiesCount.replace("{n}", fmt.number(wl.wonCount))}
              </p>
            </div>
            <div className="border-border/60 bg-surface-sunken flex flex-col justify-center rounded-lg border p-4">
              <p className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
                <TrendingDown aria-hidden="true" className="text-destructive size-3.5" />
                {rs.lost}
              </p>
              <p className="text-destructive tabular mt-1.5 font-mono text-2xl font-semibold">
                {fmt.moneyCompact(wl.lostValue)}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {rs.opportunitiesCount.replace("{n}", fmt.number(wl.lostCount))}
              </p>
            </div>
            <div className="border-border/60 col-span-2 flex items-center justify-between rounded-lg border p-3">
              <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                {rs.winRate}
              </span>
              <span className="tabular font-mono text-lg font-semibold">{wl.winRate}%</span>
            </div>
          </div>
        </ChartCard>
      </div>

      <ChartCard
        title={rs.lostReasons}
        caption={windowCaption}
        icon={<PieChartIcon className="size-4" strokeWidth={1.75} />}
      >
        <DonutChart
          data={lostSlices}
          format="number"
          centerLabel={rs.lost}
          caption={rs.lostReasons}
        />
      </ChartCard>
    </div>
  );

  /* ── Leads ─────────────────────────────────────────────────────────── */

  const sourceSlices: DonutSlice[] = windowed.leadsBySource.map((r) => ({
    id: r.key,
    label: humanize(r.key),
    value: r.count,
    href: `/leads?source=${encodeURIComponent(r.key)}`,
  }));

  const funnelStages = [
    { label: rs.funnelTotal, count: windowed.funnel.total },
    { label: rs.funnelQualified, count: windowed.funnel.qualified },
    { label: rs.funnelConverted, count: windowed.funnel.converted },
  ];

  const leads = (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={rs.leadsByStatus}
          caption={windowCaption}
          icon={<Filter className="size-4" strokeWidth={1.75} />}
          action={{ href: "/leads", label: rs.viewAll }}
        >
          <BarWidget
            entity="lead"
            data={windowed.leadsByStatus}
            caption={rs.leadsByStatus}
            drill="lead-status"
          />
        </ChartCard>

        <ChartCard
          title={rs.leadsBySource}
          caption={windowCaption}
          icon={<PieChartIcon className="size-4" strokeWidth={1.75} />}
        >
          <DonutChart
            data={sourceSlices}
            format="number"
            centerLabel={rs.totalLabel}
            caption={rs.leadsBySource}
          />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={rs.conversionFunnel}
          caption={windowCaption}
          icon={<Filter className="size-4" strokeWidth={1.75} />}
        >
          <FunnelWidget stages={funnelStages} />
        </ChartCard>

        <ChartCard
          title={rs.newLeadsTrend}
          caption={rs.trailing12m}
          icon={<TrendingUp className="size-4" strokeWidth={1.75} />}
        >
          <AreaTrendChart
            data={trend.map((p) => ({ month: p.month, newLeads: p.newLeads }))}
            series={[{ key: "newLeads", name: rs.newLeads, colorVar: "var(--chart-3)" }]}
            format="number"
            height={240}
            caption={rs.newLeadsTrend}
          />
        </ChartCard>
      </div>
    </div>
  );

  /* ── Team (tab hidden entirely for own-scope users) ────────────────── */

  const reps = windowed.repPerformance;
  const repRows: RepTableRow[] = reps.rows.map((r) => ({
    userId: r.userId,
    name: r.name,
    pipelineLabel: fmt.moneyCompact(r.openPipelineValue),
    wonLabel: fmt.moneyCompact(r.wonValue),
    wonValue: r.wonValue,
    deals: r.wonCount,
    leads: r.newLeads,
    activities: r.activityCount,
    href: `/opportunities?owner=${r.userId}`,
  }));

  const activitySlices: DonutSlice[] = windowed.activityMix.map((r) => ({
    id: r.key,
    label: humanize(r.key),
    value: r.count,
  }));

  const team =
    reps.scope === "own" ? null : (
      <div className="space-y-4">
        <ChartCard
          title={rs.repPerformance}
          caption={windowCaption}
          icon={<Users className="size-4" strokeWidth={1.75} />}
          bodyClassName="p-0"
        >
          <RepPerformanceTable
            rows={repRows}
            labels={{
              rep: rs.repName,
              pipeline: rs.repPipeline,
              won: rs.repWon,
              deals: rs.repDeals,
              leads: rs.repLeads,
              activities: rs.repActivities,
              empty: dict.common.noResults,
            }}
          />
        </ChartCard>

        <div className="grid gap-4 lg:grid-cols-2">
          {attainment && attainment.leaderboard.length > 0 && (
            <ChartCard
              title={rs.leaderboard}
              caption={windowCaption}
              icon={<Trophy className="size-4" strokeWidth={1.75} />}
              action={{ href: "/goals", label: rs.viewAll }}
            >
              <HBarList
                rows={attainment.leaderboard.slice(0, 8).map((r) => ({
                  id: `${r.userId}-${r.metric}`,
                  label: r.name,
                  value: r.attainmentPct,
                  valueLabel: `${r.attainmentPct}%`,
                  hint: dict.goals.metric[r.metric],
                  colorVar: r.attainmentPct >= 100 ? "var(--success)" : "var(--chart-1)",
                }))}
              />
            </ChartCard>
          )}

          <ChartCard
            title={rs.activityMix}
            caption={windowCaption}
            icon={<ActivityIcon className="size-4" strokeWidth={1.75} />}
            action={{ href: "/activities", label: rs.viewAll }}
          >
            <DonutChart
              data={activitySlices}
              format="number"
              centerLabel={rs.totalLabel}
              caption={rs.activityMix}
            />
          </ChartCard>
        </div>
      </div>
    );

  return (
    <div className="p-6">
      <ReportTabs overview={overview} pipeline={pipeline} leads={leads} team={team} />
    </div>
  );
}
