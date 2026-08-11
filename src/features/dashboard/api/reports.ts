import "server-only";
import { connectDb } from "@/lib/db";
import { baseQuery, guard } from "@/server/guard";
import { getOrgProfile } from "@/server/org-profile";
import { can, type SessionUser } from "@/lib/rbac";
import { Lead } from "@/features/leads/model/lead.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { listGoalAttainment } from "@/features/goals/api/queries";
import type { GoalsPageResult } from "@/features/goals/types";
import {
  activityMix,
  forecastByMonth,
  kpiDelta,
  lostReasons,
  monthlyTrends,
  repPerformance,
  twoWindowTotals,
  windowMatch,
  winLossStats,
  type ActivityMixRow,
  type ForecastMonth,
  type KpiDelta,
  type LostReasonRow,
  type RepPerformance,
  type TrendPoint,
} from "./metrics";
import {
  resolveReportWindow,
  type ReportPeriod,
  type ReportWindowInput,
} from "../report-period";

export type ReportsData = {
  period: ReportPeriod;
  /** ISO bounds of the selected window; null when the window is unbounded ("all"). */
  window: { start: string; end: string } | null;

  /** Point-in-time state — ignores the period selector (pipeline is a snapshot). */
  snapshot: {
    pipelineValue: number;
    weightedForecast: number;
    openOpportunities: number;
    pipelineByStage: { key: string; count: number; value: number }[];
    forecastByMonth: ForecastMonth[];
  };

  /** Everything here respects the selected window. */
  windowed: {
    winLoss: {
      wonCount: number;
      wonValue: number;
      lostCount: number;
      lostValue: number;
      winRate: number;
    };
    avgDealSize: number | null;
    avgSalesCycleDays: number | null;
    lostReasons: LostReasonRow[];
    leadsByStatus: { key: string; count: number }[];
    leadsBySource: { key: string; count: number }[];
    funnel: { total: number; qualified: number; converted: number; conversionRate: number };
    activityMix: ActivityMixRow[];
    repPerformance: RepPerformance;
  };

  /** Current window vs the immediately preceding equal window; null when unbounded. */
  deltas: {
    wonValue: KpiDelta;
    wonCount: KpiDelta;
    newLeads: KpiDelta;
    pipelineCreatedValue: KpiDelta;
  } | null;

  /** Fixed trailing-12-months series — independent of the period selector. */
  trend: TrendPoint[];

  /** Reused goals engine (pace + leaderboard). Null for all/custom windows or no goal:view. */
  attainment: GoalsPageResult | null;
};

export async function getReportsData(
  user: SessionUser,
  win: ReportWindowInput,
): Promise<ReportsData> {
  await guard(user, "report", "view");
  await connectDb();

  const now = new Date();
  const window = resolveReportWindow(win, now);
  const range = window ? { start: window.start, end: window.end } : null;
  const [org, leadScope, oppScope, activityScope] = await Promise.all([
    getOrgProfile(),
    baseQuery(user, "lead", {}),
    baseQuery(user, "opportunity", {}),
    baseQuery(user, "activity", {}),
  ]);
  const timezone = org.timezone;

  const attainmentPeriod =
    win.period === "month" || win.period === "quarter" || win.period === "year"
      ? win.period
      : null;

  const [
    leadsByStatusAgg,
    leadsBySourceAgg,
    winLoss,
    lost,
    forecast,
    pipelineByStageAgg,
    trend,
    mix,
    reps,
    wonDelta,
    leadsDelta,
    pipeDelta,
    attainment,
  ] = await Promise.all([
    Lead.aggregate<{ _id: string; count: number }>([
      { $match: { ...leadScope, ...(range ? windowMatch("createdAt", range) : {}) } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Lead.aggregate<{ _id: string; count: number }>([
      { $match: { ...leadScope, ...(range ? windowMatch("createdAt", range) : {}) } },
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    winLossStats({ oppScope, window: range }),
    lostReasons({ oppScope, window: range }),
    forecastByMonth({ oppScope, timezone, now }),
    Opportunity.aggregate<{ _id: string; count: number; value: number }>([
      { $match: oppScope },
      { $group: { _id: "$stage", count: { $sum: 1 }, value: { $sum: "$estimatedValue" } } },
    ]),
    monthlyTrends({ leadScope, oppScope, months: 12, timezone, now }),
    activityMix({ activityScope, window: range }),
    repPerformance({ user, oppScope, leadScope, activityScope, window: range }),
    window
      ? twoWindowTotals({
          model: Opportunity,
          match: { ...oppScope, stage: "won" },
          dateField: "closedDate",
          current: { start: window.start, end: window.end },
          previous: { start: window.prevStart, end: window.prevEnd },
          sumField: "estimatedValue",
        })
      : null,
    window
      ? twoWindowTotals({
          model: Lead,
          match: leadScope,
          dateField: "createdAt",
          current: { start: window.start, end: window.end },
          previous: { start: window.prevStart, end: window.prevEnd },
        })
      : null,
    window
      ? twoWindowTotals({
          model: Opportunity,
          match: oppScope,
          dateField: "createdAt",
          current: { start: window.start, end: window.end },
          previous: { start: window.prevStart, end: window.prevEnd },
          sumField: "estimatedValue",
        })
      : null,
    attainmentPeriod && can(user.permissions, "goal", "view")
      ? listGoalAttainment(user, { periodType: attainmentPeriod, anchor: now }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const leadsByStatus = leadsByStatusAgg.map((d) => ({ key: d._id, count: d.count }));
  const total = leadsByStatus.reduce((s, r) => s + r.count, 0);
  const qualified = leadsByStatus
    .filter((r) => r.key === "qualified" || r.key === "converted")
    .reduce((s, r) => s + r.count, 0);
  const converted = leadsByStatus.find((r) => r.key === "converted")?.count ?? 0;

  const pipelineValue = forecast.reduce((s, r) => s + r.rawValue, 0);
  const weightedForecast = forecast.reduce((s, r) => s + r.weightedValue, 0);
  const openOpportunities = forecast.reduce((s, r) => s + r.count, 0);

  return {
    period: win.period,
    window: range
      ? { start: range.start.toISOString(), end: range.end.toISOString() }
      : null,
    snapshot: {
      pipelineValue,
      weightedForecast,
      openOpportunities,
      pipelineByStage: pipelineByStageAgg.map((d) => ({
        key: d._id,
        count: d.count,
        value: d.value,
      })),
      forecastByMonth: forecast,
    },
    windowed: {
      winLoss: winLoss.winLoss,
      avgDealSize: winLoss.avgDealSize,
      avgSalesCycleDays: winLoss.avgSalesCycleDays,
      lostReasons: lost,
      leadsByStatus,
      // A null/absent source is its own bucket ("none") — folding it into the real
      // "other" LEAD_SOURCES value would collide donut keys and merge two counts.
      leadsBySource: leadsBySourceAgg.map((d) => ({ key: d._id ?? "none", count: d.count })),
      funnel: {
        total,
        qualified,
        converted,
        conversionRate: total ? Math.round((converted / total) * 100) : 0,
      },
      activityMix: mix,
      repPerformance: reps,
    },
    deltas:
      wonDelta && leadsDelta && pipeDelta
        ? {
            wonValue: kpiDelta(wonDelta.current.value, wonDelta.previous.value),
            wonCount: kpiDelta(wonDelta.current.count, wonDelta.previous.count),
            newLeads: kpiDelta(leadsDelta.current.count, leadsDelta.previous.count),
            pipelineCreatedValue: kpiDelta(pipeDelta.current.value, pipeDelta.previous.value),
          }
        : null,
    trend,
    attainment,
  };
}
