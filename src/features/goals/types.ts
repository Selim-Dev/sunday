import type { GoalMetric, GoalPace, GoalPeriod, GoalScope } from "./constants";

export type Ref = { id: string; name: string } | null;

export type GoalDTO = {
  id: string;
  scope: GoalScope;
  refId: string;
  metric: GoalMetric;
  periodType: GoalPeriod;
  periodStart: string;
  periodEnd: string;
  target: number;
  createdAt: string;
  updatedAt: string;
};

export type GoalAttainmentDTO = GoalDTO & {
  owner: Ref;
  actual: number;
  attainmentPct: number;
  remaining: number;
  pace: GoalPace;
  elapsedPct: number;
  runRateNeeded: number;
  daysLeft: number;
  memberCount?: number;
  canManage: boolean;
};

/** onTrack = pace ∈ {achieved, ahead, onPace}. */
export type GoalsSummary = {
  totalGoals: number;
  achieved: number;
  onTrack: number;
  behind: number;
  avgAttainmentPct: number;
};

export type LeaderboardRow = {
  userId: string;
  name: string;
  metric: GoalMetric;
  target: number;
  actual: number;
  attainmentPct: number;
  pace: GoalPace;
};

export type GoalsPageResult = {
  periodStart: string;
  periodEnd: string;
  rows: GoalAttainmentDTO[];
  summary: GoalsSummary;
  leaderboard: LeaderboardRow[];
};

export type DashboardGoal = {
  id: string;
  scope: GoalScope;
  metric: GoalMetric;
  ownerName: string | null;
  target: number;
  actual: number;
  attainmentPct: number;
  pace: GoalPace;
};

export type DashboardGoalsResult = {
  rows: DashboardGoal[];
  canView: boolean;
  canCreate: boolean;
};
