import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { GOAL_METRICS, GOAL_PERIODS, GOAL_SCOPES } from "@/features/goals/constants";

export {
  GOAL_METRICS,
  GOAL_PERIODS,
  GOAL_SCOPES,
  type GoalMetric,
  type GoalPeriod,
  type GoalScope,
} from "@/features/goals/constants";

const goalSchema = new Schema(
  {
    scope: { type: String, enum: GOAL_SCOPES, default: "user" },
    refId: { type: Schema.Types.ObjectId, required: true, index: true }, // user goal: the user; team goal: the manager
    metric: { type: String, enum: GOAL_METRICS, required: true },
    periodType: { type: String, enum: GOAL_PERIODS, default: "month" },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    target: { type: Number, required: true, min: 0 },
    createdById: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

goalSchema.index({ refId: 1, periodStart: 1 });
goalSchema.index({ periodType: 1, periodStart: -1 });
// Primary attainment query filters refId + periodType + period window.
goalSchema.index({ refId: 1, periodType: 1, periodStart: -1 });

export type GoalDoc = InferSchemaType<typeof goalSchema>;

export const Goal: Model<GoalDoc> =
  (models.Goal as Model<GoalDoc>) ?? model<GoalDoc>("Goal", goalSchema);
