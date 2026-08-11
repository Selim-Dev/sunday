import "server-only";
import { Types } from "mongoose";
import { differenceInCalendarDays, endOfDay, startOfDay } from "date-fns";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import { guard, teamMemberIds } from "@/server/guard";
import { Goal } from "@/features/goals/model/goal.model";
import { User } from "@/features/auth/model/user.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import {
  GOAL_METRICS,
  type GoalMetric,
  type GoalPace,
  type GoalPeriod,
  type GoalScope,
} from "@/features/goals/constants";
import { resolvePeriod } from "@/features/goals/period";
import type {
  DashboardGoal,
  DashboardGoalsResult,
  GoalAttainmentDTO,
  GoalDTO,
  GoalsPageResult,
  GoalsSummary,
  LeaderboardRow,
} from "@/features/goals/types";

/** Structural shape of a lean Goal doc — what attainment math needs. */
type GoalLean = {
  _id: unknown;
  scope: GoalScope;
  refId: Types.ObjectId;
  metric: GoalMetric;
  periodType: GoalPeriod;
  periodStart: Date;
  periodEnd: Date;
  target: number;
};

type GoalNumbers = {
  actual: number;
  attainmentPct: number;
  remaining: number;
  pace: GoalPace;
  elapsedPct: number;
  runRateNeeded: number;
  daysLeft: number;
};

function paceMath(target: number, actual: number, periodStart: Date, periodEnd: Date, now: Date) {
  const totalDays = differenceInCalendarDays(periodEnd, periodStart) + 1;
  const elapsedDays = Math.min(
    totalDays,
    Math.max(0, differenceInCalendarDays(now, periodStart) + 1),
  );
  const daysLeft = totalDays - elapsedDays;
  const expected = (target * elapsedDays) / totalDays;
  const pace: GoalPace =
    actual >= target
      ? "achieved"
      : elapsedDays === 0
        ? "onPace"
        : actual >= expected * 1.1
          ? "ahead"
          : actual >= expected * 0.9
            ? "onPace"
            : "behind";
  const remaining = Math.max(0, target - actual);
  return {
    pace,
    daysLeft,
    remaining,
    // No days left (period ended) → the goal is simply met or missed; there is no
    // meaningful "needed per day", so don't show one against "0 days left".
    runRateNeeded: remaining === 0 || daysLeft <= 0 ? 0 : remaining / daysLeft,
    attainmentPct: Math.round((actual / target) * 100),
    elapsedPct: Math.round((elapsedDays / totalDays) * 100),
  };
}

/**
 * Resolve display names for all refIds plus, for team goals, each manager's
 * member set (same semantics as `teamMemberIds`, batched into one query).
 */
async function resolveRefs(goals: GoalLean[]): Promise<{
  nameById: Map<string, string>;
  memberMap: Map<string, Types.ObjectId[]>;
}> {
  const refIds = [...new Set(goals.map((g) => String(g.refId)))];
  if (refIds.length === 0) return { nameById: new Map(), memberMap: new Map() };

  const refUsers = await User.find({ _id: { $in: refIds.map((s) => new Types.ObjectId(s)) } })
    .select("name teamId")
    .lean();
  const nameById = new Map(refUsers.map((u) => [String(u._id), u.name]));

  const mgrIds = [...new Set(goals.filter((g) => g.scope === "team").map((g) => String(g.refId)))];
  const memberMap = new Map<string, Types.ObjectId[]>();
  if (mgrIds.length === 0) return { nameById, memberMap };

  const teamIdByUser = new Map(
    refUsers.map((u) => [String(u._id), u.teamId ? String(u.teamId) : null]),
  );
  const managers = mgrIds.map((id) => ({ id, teamId: teamIdByUser.get(id) ?? null }));
  const mgrOids = mgrIds.map((s) => new Types.ObjectId(s));
  const or: Record<string, unknown>[] = [{ _id: { $in: mgrOids } }, { managerId: { $in: mgrOids } }];
  const mgrTeamOids = managers
    .filter((m) => m.teamId)
    .map((m) => new Types.ObjectId(m.teamId as string));
  if (mgrTeamOids.length) or.push({ teamId: { $in: mgrTeamOids } });

  const members = await User.find({ $or: or }).select("_id managerId teamId").lean();
  for (const m of managers) {
    const set: Types.ObjectId[] = [];
    for (const u of members) {
      const belongs =
        String(u._id) === m.id ||
        (u.managerId != null && String(u.managerId) === m.id) ||
        (m.teamId != null && u.teamId != null && String(u.teamId) === m.teamId);
      if (belongs) set.push(u._id as Types.ObjectId);
    }
    memberMap.set(m.id, set);
  }
  return { nameById, memberMap };
}

/**
 * Compute actuals for a set of goals with a fixed query budget: goals are
 * grouped by identical period window; per batch one Opportunity aggregate
 * serves both revenueWon and dealCount, plus one Lead aggregate only when a
 * leadsCreated goal exists in the batch.
 */
async function computeAttainment(
  goals: GoalLean[],
  memberMap: Map<string, Types.ObjectId[]>,
  now: Date,
): Promise<Map<string, GoalNumbers>> {
  const out = new Map<string, GoalNumbers>();
  const batches = new Map<string, GoalLean[]>();
  for (const g of goals) {
    const key = `${+g.periodStart}|${+g.periodEnd}`;
    const list = batches.get(key);
    if (list) list.push(g);
    else batches.set(key, [g]);
  }

  const membersOf = (g: GoalLean): Types.ObjectId[] =>
    g.scope === "team" ? (memberMap.get(String(g.refId)) ?? []) : [g.refId];

  // All aggregations are independent — run every batch's opportunity + lead
  // pipelines concurrently instead of serially per window.
  await Promise.all(
    [...batches.values()].map(async (batch) => {
      // endOfDay guard: legacy data stored periodEnd at 00:00 of the last day.
      const winStart = startOfDay(batch[0].periodStart);
      const winEnd = endOfDay(batch[0].periodEnd);

      const ownerById = new Map<string, Types.ObjectId>();
      for (const g of batch) for (const m of membersOf(g)) ownerById.set(String(m), m);
      const ownerIds = [...ownerById.values()];

      const revenueBy = new Map<string, number>();
      const dealsBy = new Map<string, number>();
      const leadsBy = new Map<string, number>();

      const wantsDeals =
        ownerIds.length > 0 &&
        batch.some((g) => g.metric === "revenueWon" || g.metric === "dealCount");
      const wantsLeads = ownerIds.length > 0 && batch.some((g) => g.metric === "leadsCreated");

      const [oppRows, leadRows] = await Promise.all([
        wantsDeals
          ? Opportunity.aggregate<{ _id: Types.ObjectId; revenue: number; deals: number }>([
              {
                $match: {
                  isDeleted: false,
                  stage: "won",
                  ownerId: { $in: ownerIds },
                  closedDate: { $gte: winStart, $lte: winEnd },
                },
              },
              {
                $group: {
                  _id: "$ownerId",
                  revenue: { $sum: "$estimatedValue" },
                  deals: { $sum: 1 },
                },
              },
            ])
          : Promise.resolve([]),
        wantsLeads
          ? Lead.aggregate<{ _id: Types.ObjectId; leads: number }>([
              {
                $match: {
                  isDeleted: false,
                  ownerId: { $in: ownerIds },
                  createdAt: { $gte: winStart, $lte: winEnd },
                },
              },
              { $group: { _id: "$ownerId", leads: { $sum: 1 } } },
            ])
          : Promise.resolve([]),
      ]);
      for (const r of oppRows) {
        revenueBy.set(String(r._id), r.revenue);
        dealsBy.set(String(r._id), r.deals);
      }
      for (const r of leadRows) leadsBy.set(String(r._id), r.leads);

      for (const g of batch) {
        const source =
          g.metric === "revenueWon" ? revenueBy : g.metric === "dealCount" ? dealsBy : leadsBy;
        const actual = membersOf(g).reduce((sum, m) => sum + (source.get(String(m)) ?? 0), 0);
        out.set(String(g._id), {
          actual,
          ...paceMath(g.target, actual, g.periodStart, g.periodEnd, now),
        });
      }
    }),
  );
  return out;
}

export async function listGoalAttainment(
  user: SessionUser,
  opts: { periodType: GoalPeriod; anchor: Date },
): Promise<GoalsPageResult> {
  await connectDb();
  await guard(user, "goal", "view");

  const { periodStart: winStart, periodEnd: winEnd } = resolvePeriod(opts.periodType, opts.anchor);
  const now = new Date();

  // Goals deviation: a goal carries no ownerId — visibility scope keys on
  // refId (the target user, or the manager for team goals), like the tasks
  // assignedToId deviation.
  const scope = scopeFor(user.permissions, "goal") ?? "own";
  const teamIds = scope === "team" ? await teamMemberIds(user) : [];
  const visibility: Record<string, unknown> =
    scope === "all"
      ? {}
      : scope === "team"
        ? { refId: { $in: teamIds } }
        : { refId: new Types.ObjectId(user.userId) };

  const goals: GoalLean[] = await Goal.find({
    ...visibility,
    periodType: opts.periodType,
    periodStart: { $lte: winEnd },
    periodEnd: { $gte: winStart },
  })
    .sort({ scope: 1, metric: 1, periodStart: 1 })
    .limit(200)
    .lean();

  const { nameById, memberMap } = await resolveRefs(goals);
  const numbers = await computeAttainment(goals, memberMap, now);

  const canEdit = can(user.permissions, "goal", "edit");
  const teamIdSet = new Set(teamIds.map(String));
  const canManageFor = (refId: string): boolean => {
    if (!canEdit) return false;
    if (scope === "all") return true;
    if (scope === "team") return teamIdSet.has(refId);
    return refId === user.userId;
  };

  const rows: GoalAttainmentDTO[] = goals.map((g) => {
    const dto = serializeDoc<GoalDTO>(g);
    const n = numbers.get(dto.id) as GoalNumbers;
    const name = nameById.get(dto.refId);
    return {
      ...dto,
      owner: name ? { id: dto.refId, name } : null,
      ...n,
      ...(g.scope === "team"
        ? { memberCount: (memberMap.get(dto.refId) ?? []).length }
        : {}),
      canManage: canManageFor(dto.refId),
    };
  });

  const summary: GoalsSummary = {
    totalGoals: rows.length,
    achieved: rows.filter((r) => r.pace === "achieved").length,
    onTrack: rows.filter((r) => r.pace !== "behind").length,
    behind: rows.filter((r) => r.pace === "behind").length,
    avgAttainmentPct: rows.length
      ? Math.round(rows.reduce((sum, r) => sum + r.attainmentPct, 0) / rows.length)
      : 0,
  };

  const leaderboard: LeaderboardRow[] =
    scope === "own"
      ? []
      : rows
          .filter((r) => r.scope === "user" && r.owner)
          .map((r) => ({
            userId: r.refId,
            name: (r.owner as { name: string }).name,
            metric: r.metric,
            target: r.target,
            actual: r.actual,
            attainmentPct: r.attainmentPct,
            pace: r.pace,
          }))
          .sort((a, b) => b.attainmentPct - a.attainmentPct)
          .slice(0, 20);

  return {
    periodStart: winStart.toISOString(),
    periodEnd: winEnd.toISOString(),
    rows,
    summary,
    leaderboard,
  };
}

/** Current-month goals for the dashboard panel. Never throws: renders nothing without view. */
export async function getDashboardGoals(user: SessionUser): Promise<DashboardGoalsResult> {
  if (!can(user.permissions, "goal", "view")) {
    return { rows: [], canView: false, canCreate: false };
  }
  await connectDb();

  const now = new Date();
  const { periodStart: winStart, periodEnd: winEnd } = resolvePeriod("month", now);
  const me = new Types.ObjectId(user.userId);
  const scope = scopeFor(user.permissions, "goal") ?? "own";

  const overlap = {
    periodType: "month",
    periodStart: { $lte: winEnd },
    periodEnd: { $gte: winStart },
  };
  let filter: Record<string, unknown>;
  if (scope === "own") {
    filter = { ...overlap, scope: "user", refId: me };
  } else if (scope === "team") {
    const teamIds = await teamMemberIds(user);
    filter = {
      ...overlap,
      $or: [{ scope: "team", refId: { $in: teamIds } }, { scope: "user", refId: me }],
    };
  } else {
    filter = { ...overlap, $or: [{ scope: "team" }, { scope: "user", refId: me }] };
  }

  const goals: GoalLean[] = await Goal.find(filter).limit(50).lean();
  const metricOrder = (m: GoalMetric) => GOAL_METRICS.indexOf(m);
  const top = goals
    .sort((a, b) =>
      a.scope === b.scope
        ? metricOrder(a.metric) - metricOrder(b.metric)
        : a.scope === "team"
          ? -1
          : 1,
    )
    .slice(0, 4);

  const { nameById, memberMap } = await resolveRefs(top);
  const numbers = await computeAttainment(top, memberMap, now);

  const rows: DashboardGoal[] = top.map((g) => {
    const id = String(g._id);
    const n = numbers.get(id) as GoalNumbers;
    return {
      id,
      scope: g.scope,
      metric: g.metric,
      ownerName: nameById.get(String(g.refId)) ?? null,
      target: g.target,
      actual: n.actual,
      attainmentPct: n.attainmentPct,
      pace: n.pace,
    };
  });

  return { rows, canView: true, canCreate: can(user.permissions, "goal", "create") };
}
