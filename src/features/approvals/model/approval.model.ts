import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { APPROVAL_STATUSES, APPROVAL_TYPES } from "@/lib/enums";

const APPROVAL_RELATED_TYPES = ["Lead", "Opportunity"] as const;

const approvalSchema = new Schema(
  {
    type: { type: String, enum: APPROVAL_TYPES, required: true },
    relatedType: { type: String, enum: APPROVAL_RELATED_TYPES, required: true },
    relatedId: { type: Schema.Types.ObjectId, refPath: "relatedType", required: true },
    relatedName: String,
    requestedById: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    approverId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: APPROVAL_STATUSES, default: "draft", required: true, index: true },
    amount: Number,
    requestComment: String,
    approvalComment: String,
    submittedAt: Date,
    decisionAt: Date,
  },
  { timestamps: true },
);

approvalSchema.index({ approverId: 1, status: 1 });
approvalSchema.index({ requestedById: 1, status: 1 });
// Serves the governance gate lookup, duplicate-request check, and record-state read.
approvalSchema.index({ relatedId: 1, type: 1, status: 1 });

export type ApprovalDoc = InferSchemaType<typeof approvalSchema>;

export const Approval: Model<ApprovalDoc> =
  (models.Approval as Model<ApprovalDoc>) ?? model<ApprovalDoc>("Approval", approvalSchema);
