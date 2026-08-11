import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields, RELATED_TYPES } from "@/lib/model";
import { ACTIVITY_TYPES, SYSTEM_EVENT_TYPES } from "@/lib/enums";

const activitySchema = new Schema(
  {
    type: {
      type: String,
      enum: [...ACTIVITY_TYPES, ...SYSTEM_EVENT_TYPES],
      required: true,
      index: true,
    },
    isSystem: { type: Boolean, default: false },
    relatedType: { type: String, enum: RELATED_TYPES, required: true, index: true },
    relatedId: { type: Schema.Types.ObjectId, refPath: "relatedType", required: true, index: true },
    subject: String,
    description: String,
    occurredAt: { type: Date, default: Date.now, index: true },
    meta: { type: Schema.Types.Mixed },
    ...auditableFields,
  },
  { timestamps: true },
);

activitySchema.index({ relatedType: 1, relatedId: 1, occurredAt: -1 });
activitySchema.index({ ownerId: 1, occurredAt: -1 }); // rep activity mix/leaderboard

export type ActivityDoc = InferSchemaType<typeof activitySchema>;

export const Activity: Model<ActivityDoc> =
  (models.Activity as Model<ActivityDoc>) ?? model<ActivityDoc>("Activity", activitySchema);
