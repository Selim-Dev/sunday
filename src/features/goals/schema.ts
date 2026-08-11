import { z } from "zod";
import { GOAL_METRICS, GOAL_PERIODS, GOAL_SCOPES } from "./constants";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const fields = {
  scope: z.enum(GOAL_SCOPES).default("user"),
  refId: objectId, // user goal: the user; team goal: the manager
  metric: z.enum(GOAL_METRICS),
  periodType: z.enum(GOAL_PERIODS).default("month"),
  // Anchor "yyyy-MM-dd"; the server normalizes it to the period bounds.
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Period is required"),
  target: z.coerce
    .number()
    .positive("Target must be greater than zero")
    .max(1_000_000_000, "Target is too large"),
};

export const createGoalSchema = z.object(fields);
export type CreateGoalInput = z.infer<typeof createGoalSchema>;

export const updateGoalSchema = z.object({
  id: objectId,
  patch: z.object(fields).partial(),
});
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;

export const deleteGoalSchema = z.object({ id: objectId });
