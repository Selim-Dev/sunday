import "server-only";
import { Types } from "mongoose";
import { startOfDay, endOfDay, startOfMonth } from "date-fns";
import { connectDb } from "@/lib/db";
import { baseQuery } from "@/server/guard";
import type { SessionUser } from "@/lib/rbac";
import { Lead } from "@/features/leads/model/lead.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Task } from "@/features/tasks/model/task.model";
import { listActivities, type ActivityRow } from "@/features/activities/api/global";
import { getDashboardGoals } from "@/features/goals/api/queries";
import type { DashboardGoalsResult } from "@/features/goals/types";
import { getOrgProfile } from "@/server/org-profile";
import { kpiDelta, monthlyTrends, type KpiDelta, type TrendPoint } from "./metrics";

const iso = (v: unknown): string =>
  v instanceof Date ? v.toISOString() : v ? String(v) : "";

export type FollowUpRow = {
  id: string;
  name: string;
  companyName: string;
  status: string;
  nextFollowUpAt: string;
};

export type DashboardTaskRow = {
  id: string;
  title: string;
  dueDate: string;
  status: string;
  priority: string | null;
  relatedType: string | null;
  relatedId: string | null;
};

export type DashboardData = {
  stats: {
    openLeads: number;
    openOpportunities: number;
    pipelineValue: number;
    weightedForecast: number;
    wonValueThisMonth: number;
    conversionRate: number;
    overdueTasks: number;
    followUpsDueToday: number;
  };
  leadsByStatus: { key: string; count: number }[];
  opportunitiesByStage: { key: string; count: number; value: number }[];
  recentLeads: { id: string; name: string; status: string; companyName: string }[];
  recentOpportunities: { id: string; name: string; stage: string; estimatedValue: number }[];
  /** Actionable: leads whose follow-up is overdue or due today (soonest first). */
  followUps: FollowUpRow[];
  /** Actionable: the signed-in user's open tasks (soonest due first). */
  myTasks: DashboardTaskRow[];
  /** Recent workspace activity, scoped to what the user may see. */
  recentActivity: ActivityRow[];
  /** Current-month quota attainment for the "Quota attainment" panel. */
  goals: DashboardGoalsResult;
  /** Trailing 6 months for KPI sparklines (won value, new leads, pipeline created). */
  trend: TrendPoint[];
  /** This month vs last month, derived from the trend buckets (zero extra queries). */
  deltas: {
    wonValue: KpiDelta;
    newLeads: KpiDelta;
    pipelineCreatedValue: KpiDelta;
  };
};

const CLOSED_LEAD = ["converted", "lost", "unqualified"];
const CLOSED_OPP = ["won", "lost"];

export async function getDashboard(user: SessionUser): Promise<DashboardData> {
  await connectDb();
  const me = new Types.ObjectId(user.userId);

  const [org, leadScope, oppScope] = await Promise.all([
    getOrgProfile(),
    baseQuery(user, "lead", {}),
    baseQuery(user, "opportunity", {}),
  ]);
  const now = new Date();

  const [
    openLeads,
    totalLeads,
    convertedLeads,
    openOppDocs,
    wonAgg,
    overdueTasks,
    followUpsDueToday,
    leadsByStatusAgg,
    oppsByStageAgg,
    recentLeadsDocs,
    recentOppDocs,
    followUpDocs,
    myTaskDocs,
    activityResult,
    goalsResult,
    trend,
  ] = await Promise.all([
    Lead.countDocuments({ ...leadScope, status: { $nin: CLOSED_LEAD } } as Record<string, unknown>),
    Lead.countDocuments(leadScope),
    Lead.countDocuments({ ...leadScope, status: "converted" } as Record<string, unknown>),
    Opportunity.find({ ...oppScope, stage: { $nin: CLOSED_OPP } } as Record<string, unknown>)
      .select("estimatedValue probability")
      .lean(),
    Opportunity.aggregate<{ _id: null; total: number }>([
      { $match: { ...oppScope, stage: "won", closedDate: { $gte: startOfMonth(now) } } },
      { $group: { _id: null, total: { $sum: "$estimatedValue" } } },
    ]),
    Task.countDocuments({
      assignedToId: me,
      isDeleted: false,
      status: { $nin: ["completed", "cancelled"] },
      dueDate: { $lt: startOfDay(now) },
    } as Record<string, unknown>),
    Lead.countDocuments({
      ...leadScope,
      nextFollowUpAt: { $gte: startOfDay(now), $lte: endOfDay(now) },
    }),
    Lead.aggregate<{ _id: string; count: number }>([
      { $match: leadScope },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Opportunity.aggregate<{ _id: string; count: number; value: number }>([
      { $match: oppScope },
      { $group: { _id: "$stage", count: { $sum: 1 }, value: { $sum: "$estimatedValue" } } },
    ]),
    Lead.find(leadScope).sort({ updatedAt: -1 }).limit(5).select("name status companyName").lean(),
    Opportunity.find(oppScope).sort({ updatedAt: -1 }).limit(5).select("name stage estimatedValue").lean(),
    // Actionable follow-ups: overdue or due today, soonest first.
    Lead.find({
      ...leadScope,
      status: { $nin: CLOSED_LEAD },
      nextFollowUpAt: { $ne: null, $lte: endOfDay(now) },
    } as Record<string, unknown>)
      .sort({ nextFollowUpAt: 1 })
      .limit(6)
      .select("name companyName status nextFollowUpAt")
      .lean(),
    // My open tasks, soonest due first.
    Task.find({
      assignedToId: me,
      isDeleted: false,
      status: { $nin: ["completed", "cancelled"] },
    } as Record<string, unknown>)
      .sort({ dueDate: 1 })
      .limit(6)
      .select("title dueDate status priority relatedType relatedId")
      .lean(),
    listActivities(user, { pageSize: 6 }),
    getDashboardGoals(user),
    monthlyTrends({ leadScope, oppScope, months: 6, timezone: org.timezone, now }),
  ]);

  const pipelineValue = openOppDocs.reduce((s, o) => s + (o.estimatedValue ?? 0), 0);
  const weightedForecast = openOppDocs.reduce(
    (s, o) => s + (o.estimatedValue ?? 0) * ((o.probability ?? 0) / 100),
    0,
  );

  return {
    stats: {
      openLeads,
      openOpportunities: openOppDocs.length,
      pipelineValue,
      weightedForecast: Math.round(weightedForecast),
      wonValueThisMonth: wonAgg[0]?.total ?? 0,
      conversionRate: totalLeads ? Math.round((convertedLeads / totalLeads) * 100) : 0,
      overdueTasks,
      followUpsDueToday,
    },
    leadsByStatus: leadsByStatusAgg.map((d) => ({ key: d._id, count: d.count })),
    opportunitiesByStage: oppsByStageAgg.map((d) => ({ key: d._id, count: d.count, value: d.value })),
    recentLeads: recentLeadsDocs.map((d) => ({
      id: String(d._id),
      name: d.name as string,
      status: d.status as string,
      companyName: d.companyName as string,
    })),
    recentOpportunities: recentOppDocs.map((d) => ({
      id: String(d._id),
      name: d.name as string,
      stage: d.stage as string,
      estimatedValue: (d.estimatedValue as number) ?? 0,
    })),
    followUps: followUpDocs.map((d) => ({
      id: String(d._id),
      name: d.name as string,
      companyName: d.companyName as string,
      status: d.status as string,
      nextFollowUpAt: iso(d.nextFollowUpAt),
    })),
    myTasks: myTaskDocs.map((d) => ({
      id: String(d._id),
      title: d.title as string,
      dueDate: iso(d.dueDate),
      status: d.status as string,
      priority: (d.priority as string) ?? null,
      relatedType: (d.relatedType as string) ?? null,
      relatedId: d.relatedId ? String(d.relatedId) : null,
    })),
    recentActivity: activityResult.rows,
    goals: goalsResult,
    trend,
    deltas: {
      wonValue: kpiDelta(
        trend.at(-1)?.wonValue ?? 0,
        trend.at(-2)?.wonValue ?? 0,
      ),
      newLeads: kpiDelta(trend.at(-1)?.newLeads ?? 0, trend.at(-2)?.newLeads ?? 0),
      pipelineCreatedValue: kpiDelta(
        trend.at(-1)?.pipelineCreatedValue ?? 0,
        trend.at(-2)?.pipelineCreatedValue ?? 0,
      ),
    },
  };
}
