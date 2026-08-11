/** Client-safe goal enums — shared by the Mongoose schema, zod, and UI. */

export const GOAL_SCOPES = ["user", "team"] as const;
export type GoalScope = (typeof GOAL_SCOPES)[number];

export const GOAL_METRICS = ["revenueWon", "dealCount", "leadsCreated"] as const;
export type GoalMetric = (typeof GOAL_METRICS)[number];

export const GOAL_PERIODS = ["month", "quarter", "year"] as const;
export type GoalPeriod = (typeof GOAL_PERIODS)[number];

export const GOAL_PACES = ["achieved", "ahead", "onPace", "behind"] as const;
export type GoalPace = (typeof GOAL_PACES)[number];
