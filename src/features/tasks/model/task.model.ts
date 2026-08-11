import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields, RELATED_TYPES } from "@/lib/model";
import { PRIORITIES, TASK_STATUSES } from "@/lib/enums";

const taskSchema = new Schema(
  {
    title: { type: String, required: true },
    assignedToId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    dueDate: { type: Date, required: true, index: true },
    status: { type: String, enum: TASK_STATUSES, default: "notStarted", required: true, index: true },
    relatedType: { type: String, enum: RELATED_TYPES, index: true },
    relatedId: { type: Schema.Types.ObjectId, refPath: "relatedType", index: true },
    priority: { type: String, enum: PRIORITIES },
    description: String,
    reminderAt: Date,
    comments: String,
    completedAt: Date,
    ...auditableFields,
  },
  { timestamps: true },
);

taskSchema.index({ assignedToId: 1, status: 1, dueDate: 1 });
taskSchema.index({ relatedType: 1, relatedId: 1 });

export type TaskDoc = InferSchemaType<typeof taskSchema>;

export const Task: Model<TaskDoc> =
  (models.Task as Model<TaskDoc>) ?? model<TaskDoc>("Task", taskSchema);
