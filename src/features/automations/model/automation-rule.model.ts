import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import {
  AUTOMATION_EVENTS,
  AUTOMATION_ACTION_TYPES,
  type AutomationEvent,
  type AutomationActionType,
} from "@/features/automations/constants";

export {
  AUTOMATION_EVENTS,
  AUTOMATION_ACTION_TYPES,
  type AutomationEvent,
  type AutomationActionType,
};

const conditionSchema = new Schema(
  { field: String, op: { type: String, enum: ["eq", "ne", "gte", "lte"] }, value: Schema.Types.Mixed },
  { _id: false },
);

const actionSchema = new Schema(
  { type: { type: String, enum: AUTOMATION_ACTION_TYPES }, params: Schema.Types.Mixed },
  { _id: false },
);

const automationRuleSchema = new Schema(
  {
    name: { type: String, required: true },
    module: { type: String, required: true, index: true },
    event: { type: String, enum: AUTOMATION_EVENTS, required: true, index: true },
    conditions: { type: [conditionSchema], default: [] },
    actions: { type: [actionSchema], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    createdById: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export type AutomationRuleDoc = InferSchemaType<typeof automationRuleSchema>;

export const AutomationRule: Model<AutomationRuleDoc> =
  (models.AutomationRule as Model<AutomationRuleDoc>) ??
  model<AutomationRuleDoc>("AutomationRule", automationRuleSchema);
