import "server-only";
import { Types } from "mongoose";
import { eachMonthOfInterval, format, startOfMonth, subMonths } from "date-fns";
import { Lead } from "@/features/leads/model/lead.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Activity } from "@/features/activities/model/activity.model";
import { User } from "@/features/auth/model/user.model";
import { teamMemberIds } from "@/server/guard";
import { scopeFor, type SessionUser } from "@/lib/rbac";

/**
 * Shared analytics aggregation builders for the dashboard + reports pages.
 *
 * Contract: every builder receives PRE-SCOPED Mongo filters produced by
 * `baseQuery(user, module, …)` — nothing here constructs its own access scope.
 *
 * Timezone policy: month buckets group with `$dateToString` in the ORG timezone
 * (so "July" means July in Riyadh, not UTC); window edges stay server-local
 * date-fns math — the established convention shared with the goals engine. A
 * record landing within the tz offset of a month edge can fall in adjacent
 * buckets between the two systems; accepted and documented here.
 */

type Filter = Record<string, unknown>;

/** Percent-change KPI pair. `deltaPct` is null when previous === 0 (UI renders "new"). */
export type KpiDelta = {
  current: number;
  previous: number;
  deltaPct: number | null;
};

export function kpiDelta(current: number, previous: number): KpiDelta {
  return {
    current,
    previous,
    deltaPct: previous ? Math.round(((current - previous) / previous) * 100) : null,
  };
}

/** One month bucket of the revenue/leads/pipeline trend. `month` = ISO first-of-month. */
export type TrendPoint = {
  month: string;
  wonValue: number;
  wonCount: number;
  newLeads: number;
  pipelineCreatedValue: number;
  pipelineCreatedCount: number;
};

/** Open pipeline grouped by month of expectedCloseDate. */
export type ForecastMonth = {
  /** ISO first-of-month, or "overdue" (expected close already past) / "later" (beyond horizon). */
  month: string;
  rawValue: number;
  weightedValue: number;
  count: number;
};

export type LostReasonRow = { reason: string; count: number; value: number };
export type ActivityMixRow = { key: string; count: number };

export type RepPerformanceRow = {
  userId: string;
  name: string;
  openPipelineValue: number;
  openCount: number;
  wonValue: number;
  wonCount: number;
  newLeads: number;
  activityCount: number;
};

export type RepPerformance = {
  /** Visibility scope the table was computed under; "own" → UI renders a personal card. */
  scope: "own" | "team" | "all";
  /** Sorted by wonValue desc, capped at 20. Exactly one row (self) under "own" scope. */
  rows: RepPerformanceRow[];
};

export const OPEN_OPP_STAGES = { $nin: ["won", "lost"] };

const monthKey = (d: Date) => format(d, "yyyy-MM");

/** `{ field: { $gte, $lte } }` for a bounded window; `{ field: fallback }` when unbounded. */
export function windowMatch(
  field: string,
  window: { start: Date; end: Date } | null,
  fallback: unknown = { $ne: null },
): Filter {
  return window ? { [field]: { $gte: window.start, $lte: window.end } } : { [field]: fallback };
}

type MonthBucket = { _id: string; value?: number; count: number };

const groupByMonth = (dateField: string, timezone: string, sumValue?: string) => [
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m", date: `$${dateField}`, timezone } },
      ...(sumValue ? { value: { $sum: `$${sumValue}` } } : {}),
      count: { $sum: 1 },
    },
  },
];

/** Zero-filled monthly series over the trailing `months` window (current month inclusive). */
export async function monthlyTrends(opts: {
  leadScope: Filter;
  oppScope: Filter;
  months: 6 | 12;
  timezone: string;
  now: Date;
}): Promise<TrendPoint[]> {
  const { leadScope, oppScope, months, timezone, now } = opts;
  const windowStart = subMonths(startOfMonth(now), months - 1);

  const [wonAgg, leadAgg, pipeAgg] = await Promise.all([
    Opportunity.aggregate<MonthBucket>([
      { $match: { ...oppScope, stage: "won", closedDate: { $gte: windowStart, $ne: null } } },
      ...groupByMonth("closedDate", timezone, "estimatedValue"),
    ]),
    Lead.aggregate<MonthBucket>([
      { $match: { ...leadScope, createdAt: { $gte: windowStart } } },
      ...groupByMonth("createdAt", timezone),
    ]),
    Opportunity.aggregate<MonthBucket>([
      { $match: { ...oppScope, createdAt: { $gte: windowStart } } },
      ...groupByMonth("createdAt", timezone, "estimatedValue"),
    ]),
  ]);

  const byKey = <T extends MonthBucket>(rows: T[]) =>
    new Map(rows.map((r) => [r._id, r] as const));
  const won = byKey(wonAgg);
  const leads = byKey(leadAgg);
  const pipe = byKey(pipeAgg);

  return eachMonthOfInterval({ start: windowStart, end: now }).map((m) => {
    const k = monthKey(m);
    return {
      month: `${k}-01`,
      wonValue: won.get(k)?.value ?? 0,
      wonCount: won.get(k)?.count ?? 0,
      newLeads: leads.get(k)?.count ?? 0,
      pipelineCreatedValue: pipe.get(k)?.value ?? 0,
      pipelineCreatedCount: pipe.get(k)?.count ?? 0,
    };
  });
}

/**
 * Open pipeline bucketed by expectedCloseDate month (org tz). Past-due buckets fold
 * into "overdue" (first), months beyond `horizon` fold into "later" (last) — the rows
 * always sum to the full open pipeline, so callers derive the pipeline KPIs for free.
 */
export async function forecastByMonth(opts: {
  oppScope: Filter;
  timezone: string;
  now: Date;
  horizon?: number;
}): Promise<ForecastMonth[]> {
  const { oppScope, timezone, now, horizon = 6 } = opts;

  const agg = await Opportunity.aggregate<{
    _id: string;
    rawValue: number;
    weightedValue: number;
    count: number;
  }>([
    { $match: { ...oppScope, stage: OPEN_OPP_STAGES } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$expectedCloseDate", timezone } },
        rawValue: { $sum: "$estimatedValue" },
        weightedValue: {
          $sum: {
            $multiply: ["$estimatedValue", { $divide: [{ $ifNull: ["$probability", 0] }, 100] }],
          },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const nowKey = monthKey(now);
  const horizonKey = monthKey(subMonths(startOfMonth(now), -(horizon - 1)));
  const fold = new Map<string, ForecastMonth>();
  const bucket = (key: string): ForecastMonth => {
    let row = fold.get(key);
    if (!row) {
      row = { month: key, rawValue: 0, weightedValue: 0, count: 0 };
      fold.set(key, row);
    }
    return row;
  };

  for (const r of agg) {
    const key = r._id < nowKey ? "overdue" : r._id > horizonKey ? "later" : `${r._id}-01`;
    const row = bucket(key);
    row.rawValue += r.rawValue;
    row.weightedValue += r.weightedValue;
    row.count += r.count;
  }

  const months = [...fold.values()]
    .filter((r) => r.month !== "overdue" && r.month !== "later")
    .sort((a, b) => a.month.localeCompare(b.month));
  const overdue = fold.get("overdue");
  const later = fold.get("later");
  return [
    ...(overdue ? [overdue] : []),
    ...months,
    ...(later ? [later] : []),
  ].map((r) => ({ ...r, weightedValue: Math.round(r.weightedValue) }));
}

export type WinLossStats = {
  winLoss: {
    wonCount: number;
    wonValue: number;
    lostCount: number;
    lostValue: number;
    winRate: number;
  };
  avgDealSize: number | null;
  avgSalesCycleDays: number | null;
};

/** One aggregate serving win/loss counts+values, avg deal size and avg sales cycle. */
export async function winLossStats(opts: {
  oppScope: Filter;
  window: { start: Date; end: Date } | null;
}): Promise<WinLossStats> {
  const agg = await Opportunity.aggregate<{
    _id: string;
    count: number;
    value: number;
    avgSize: number | null;
    avgCycleDays: number | null;
  }>([
    {
      $match: {
        ...opts.oppScope,
        stage: { $in: ["won", "lost"] },
        ...windowMatch("closedDate", opts.window),
      },
    },
    {
      $group: {
        _id: "$stage",
        count: { $sum: 1 },
        value: { $sum: "$estimatedValue" },
        avgSize: { $avg: "$estimatedValue" },
        avgCycleDays: {
          $avg: { $dateDiff: { startDate: "$createdAt", endDate: "$closedDate", unit: "day" } },
        },
      },
    },
  ]);

  const won = agg.find((r) => r._id === "won");
  const lost = agg.find((r) => r._id === "lost");
  const wonCount = won?.count ?? 0;
  const lostCount = lost?.count ?? 0;
  const decided = wonCount + lostCount;

  return {
    winLoss: {
      wonCount,
      wonValue: won?.value ?? 0,
      lostCount,
      lostValue: lost?.value ?? 0,
      winRate: decided ? Math.round((wonCount / decided) * 100) : 0,
    },
    avgDealSize: wonCount ? Math.round(won?.avgSize ?? 0) : null,
    avgSalesCycleDays: wonCount ? Math.round(won?.avgCycleDays ?? 0) : null,
  };
}

/** Lost opportunities grouped by (free-text) reason; top 8, nulls → "unspecified". */
export async function lostReasons(opts: {
  oppScope: Filter;
  window: { start: Date; end: Date } | null;
}): Promise<LostReasonRow[]> {
  const agg = await Opportunity.aggregate<{ _id: string; count: number; value: number }>([
    {
      $match: {
        ...opts.oppScope,
        stage: "lost",
        ...windowMatch("closedDate", opts.window),
      },
    },
    {
      $group: {
        _id: { $ifNull: ["$lostReason", "unspecified"] },
        count: { $sum: 1 },
        value: { $sum: "$estimatedValue" },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 8 },
  ]);
  return agg.map((r) => ({ reason: r._id || "unspecified", count: r.count, value: r.value }));
}

/** Human activity counts by type within the window. */
export async function activityMix(opts: {
  activityScope: Filter;
  window: { start: Date; end: Date } | null;
}): Promise<ActivityMixRow[]> {
  const agg = await Activity.aggregate<{ _id: string; count: number }>([
    {
      $match: {
        ...opts.activityScope,
        isSystem: false,
        ...windowMatch("occurredAt", opts.window),
      },
    },
    { $group: { _id: "$type", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  return agg.map((r) => ({ key: r._id, count: r.count }));
}

/** Two-window sum/count for KPI deltas: one aggregate, `$cond`-bucketed. */
export async function twoWindowTotals(opts: {
  model: typeof Opportunity | typeof Lead;
  match: Filter;
  dateField: string;
  current: { start: Date; end: Date };
  previous: { start: Date; end: Date };
  sumField?: string;
}): Promise<{ current: { value: number; count: number }; previous: { value: number; count: number } }> {
  const { model, match, dateField, current, previous, sumField } = opts;
  const agg = await (model as typeof Opportunity).aggregate<{
    _id: string;
    value: number;
    count: number;
  }>([
    {
      $match: {
        ...match,
        [dateField]: { $gte: previous.start, $lte: current.end },
      },
    },
    {
      $group: {
        _id: {
          $cond: [{ $gte: [`$${dateField}`, current.start] }, "current", "previous"],
        },
        value: { $sum: sumField ? `$${sumField}` : 1 },
        count: { $sum: 1 },
      },
    },
  ]);
  const pick = (k: string) => {
    const row = agg.find((r) => r._id === k);
    return { value: row?.value ?? 0, count: row?.count ?? 0 };
  };
  return { current: pick("current"), previous: pick("previous") };
}

/**
 * Per-rep performance: open pipeline, won in window, leads created, human activities.
 * Team scope seeds the row set from teamMemberIds so zero-data reps still appear.
 */
export async function repPerformance(opts: {
  user: SessionUser;
  oppScope: Filter;
  leadScope: Filter;
  activityScope: Filter;
  window: { start: Date; end: Date } | null;
}): Promise<RepPerformance> {
  const { user, oppScope, leadScope, activityScope, window } = opts;
  const scope = (scopeFor(user.permissions, "opportunity") ?? "own") as "own" | "team" | "all";

  type OwnerBucket = { _id: Types.ObjectId; value?: number; count: number };
  const byOwner = (sumValue?: string) => [
    {
      $group: {
        _id: "$ownerId",
        ...(sumValue ? { value: { $sum: `$${sumValue}` } } : {}),
        count: { $sum: 1 },
      },
    },
  ];

  const [openAgg, wonAgg, leadAgg, actAgg, teamIds] = await Promise.all([
    Opportunity.aggregate<OwnerBucket>([
      { $match: { ...oppScope, stage: OPEN_OPP_STAGES } },
      ...byOwner("estimatedValue"),
    ]),
    Opportunity.aggregate<OwnerBucket>([
      { $match: { ...oppScope, stage: "won", ...windowMatch("closedDate", window) } },
      ...byOwner("estimatedValue"),
    ]),
    Lead.aggregate<OwnerBucket>([
      { $match: { ...leadScope, ...(window ? windowMatch("createdAt", window) : {}) } },
      ...byOwner(),
    ]),
    Activity.aggregate<OwnerBucket>([
      {
        $match: {
          ...activityScope,
          isSystem: false,
          ...(window ? windowMatch("occurredAt", window) : {}),
        },
      },
      ...byOwner(),
    ]),
    scope === "team" ? teamMemberIds(user) : Promise.resolve([] as Types.ObjectId[]),
  ]);

  const rows = new Map<string, Omit<RepPerformanceRow, "name">>();
  const ensure = (id: string) => {
    let row = rows.get(id);
    if (!row) {
      row = {
        userId: id,
        openPipelineValue: 0,
        openCount: 0,
        wonValue: 0,
        wonCount: 0,
        newLeads: 0,
        activityCount: 0,
      };
      rows.set(id, row);
    }
    return row;
  };

  for (const id of teamIds) ensure(String(id));
  if (scope === "own") ensure(user.userId);
  for (const r of openAgg) {
    const row = ensure(String(r._id));
    row.openPipelineValue = r.value ?? 0;
    row.openCount = r.count;
  }
  for (const r of wonAgg) {
    const row = ensure(String(r._id));
    row.wonValue = r.value ?? 0;
    row.wonCount = r.count;
  }
  for (const r of leadAgg) ensure(String(r._id)).newLeads = r.count;
  for (const r of actAgg) ensure(String(r._id)).activityCount = r.count;

  // Single post-pass name resolution — the only query outside the Promise.all above.
  const ids = [...rows.keys()].map((id) => new Types.ObjectId(id));
  const users = ids.length
    ? await User.find({ _id: { $in: ids } })
        .select("name")
        .lean()
    : [];
  const names = new Map(users.map((u) => [String(u._id), u.name as string]));

  const resolved: RepPerformanceRow[] = [...rows.values()]
    .map((r) => ({ ...r, name: names.get(r.userId) ?? "—" }))
    .sort((a, b) => b.wonValue - a.wonValue || b.openPipelineValue - a.openPipelineValue)
    .slice(0, 20);

  return { scope, rows: resolved };
}
