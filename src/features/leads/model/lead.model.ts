import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields } from "@/lib/model";
import {
  INTEREST_LEVELS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  PRIORITIES,
} from "@/lib/enums";

const leadSchema = new Schema(
  {
    name: { type: String, required: true },
    companyName: { type: String, required: true, index: true },
    contactPerson: { type: String, required: true },
    email: { type: String, lowercase: true, trim: true },
    mobile: { type: String, trim: true },
    status: { type: String, enum: LEAD_STATUSES, default: "new", required: true, index: true },
    source: { type: String, enum: LEAD_SOURCES, required: true },
    // Free-text detail, only ever set while `source` is "other".
    sourceOther: { type: String, trim: true },
    // Who handed the lead over, only ever set while `status` is "assigned".
    assignedById: { type: Schema.Types.ObjectId, ref: "User" },

    jobTitle: String,
    city: String,
    country: String,
    industry: String,
    priority: { type: String, enum: PRIORITIES, index: true },
    estimatedValue: { type: Number, min: 0 },
    expectedRequirement: String,
    nextFollowUpAt: { type: Date, index: true },
    lastContactedAt: Date,
    qualificationNotes: String,
    interestLevel: { type: String, enum: INTEREST_LEVELS },
    expectedTimeline: String,
    budgetAvailable: Boolean,
    decisionMakerIdentified: Boolean,
    needIdentified: Boolean,

    convertedAt: Date,
    convertedById: { type: Schema.Types.ObjectId, ref: "User" },
    convertedAccountId: { type: Schema.Types.ObjectId, ref: "Account" },
    convertedContactId: { type: Schema.Types.ObjectId, ref: "Contact" },
    convertedOpportunityId: { type: Schema.Types.ObjectId, ref: "Opportunity" },

    tagIds: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
    score: { type: Number, default: 0 },
    scoreBand: { type: String, enum: ["hot", "warm", "cold"], default: "cold" },
    lastActivityAt: { type: Date, index: true },
    customFields: { type: Schema.Types.Mixed },
    ...auditableFields,
  },
  { timestamps: true },
);

// Either-email-or-mobile is enforced in the zod schema (shared client + server).
leadSchema.index({ ownerId: 1, status: 1 });
leadSchema.index({ status: 1, nextFollowUpAt: 1 });
leadSchema.index({ ownerId: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 }); // all-scope monthly trend aggregations
leadSchema.index({ name: "text", companyName: "text", contactPerson: "text" });

export type LeadDoc = InferSchemaType<typeof leadSchema>;

export const Lead: Model<LeadDoc> =
  (models.Lead as Model<LeadDoc>) ?? model<LeadDoc>("Lead", leadSchema);
