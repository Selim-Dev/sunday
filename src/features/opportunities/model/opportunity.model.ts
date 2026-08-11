import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields } from "@/lib/model";
import { OPPORTUNITY_SOURCES, OPPORTUNITY_STAGES, PRIORITIES } from "@/lib/enums";

const opportunitySchema = new Schema(
  {
    name: { type: String, required: true },
    accountId: { type: Schema.Types.ObjectId, ref: "Account", required: true, index: true },
    stage: {
      type: String,
      enum: OPPORTUNITY_STAGES,
      default: "newOpportunity",
      required: true,
      index: true,
    },
    estimatedValue: { type: Number, required: true, min: 0 },
    expectedCloseDate: { type: Date, required: true, index: true },
    relatedContactId: { type: Schema.Types.ObjectId, ref: "Contact", index: true },
    probability: { type: Number, min: 0, max: 100 },
    source: { type: String, enum: OPPORTUNITY_SOURCES },
    priority: { type: String, enum: PRIORITIES },
    description: String,
    nextStep: String,
    lostReason: String,
    closedDate: Date,
    stageEnteredAt: { type: Date, default: Date.now },
    tagIds: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
    lastActivityAt: { type: Date, index: true },
    customFields: { type: Schema.Types.Mixed },
    ...auditableFields,
  },
  { timestamps: true },
);

opportunitySchema.index({ ownerId: 1, stage: 1 });
opportunitySchema.index({ stage: 1, expectedCloseDate: 1 });
opportunitySchema.index({ stage: 1, closedDate: -1 });
opportunitySchema.index({ name: "text" });

export type OpportunityDoc = InferSchemaType<typeof opportunitySchema>;

export const Opportunity: Model<OpportunityDoc> =
  (models.Opportunity as Model<OpportunityDoc>) ??
  model<OpportunityDoc>("Opportunity", opportunitySchema);
