import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LOCALES } from "@/lib/i18n/config";
import { FORM_FIELD_KEYS, LEAD_FORM_SLUG_REGEX } from "@/features/forms/constants";

const formFieldSchema = new Schema(
  {
    key: { type: String, enum: FORM_FIELD_KEYS, required: true },
    label: { type: String, trim: true },
    required: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

// Config doc like AutomationRule: no auditableFields, hard delete. The unique
// slug index doubles as the public lookup index.
const leadFormSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: LEAD_FORM_SLUG_REGEX,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    locale: { type: String, enum: LOCALES, default: "en", required: true },
    isActive: { type: Boolean, default: true, index: true },
    fields: { type: [formFieldSchema], default: [] },
    assignToId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    submissionCount: { type: Number, default: 0 },
    // dailyCount belongs to dayKey ("YYYY-MM-DD", UTC); it resets when the key rolls over.
    dailyCount: { type: Number, default: 0 },
    dayKey: { type: String },
    createdById: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedById: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type LeadFormDoc = InferSchemaType<typeof leadFormSchema>;

export const LeadForm: Model<LeadFormDoc> =
  (models.LeadForm as Model<LeadFormDoc>) ?? model<LeadFormDoc>("LeadForm", leadFormSchema);
