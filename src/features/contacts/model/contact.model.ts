import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields } from "@/lib/model";
import {
  CONTACT_STATUSES,
  CONTACT_TYPES,
  INFLUENCE_LEVELS,
  PREFERRED_CONTACT_METHODS,
  RELATIONSHIP_STRENGTHS,
} from "@/lib/enums";
import { LOCALES } from "@/lib/i18n/config";

const contactSchema = new Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, lowercase: true, trim: true, index: true },
    mobile: { type: String, trim: true, index: true },
    accountId: { type: Schema.Types.ObjectId, ref: "Account", index: true },
    /**
     * Free-text company for contacts whose employer isn't an Account yet. Only
     * one of `accountId` / `companyName` is kept — see the contact form's
     * "company not listed" toggle.
     */
    companyName: { type: String, trim: true },

    jobTitle: String,
    department: String,
    officePhone: String,
    city: String,
    country: String,
    preferredLanguage: { type: String, enum: LOCALES },
    contactType: { type: String, enum: CONTACT_TYPES, index: true },
    status: { type: String, enum: CONTACT_STATUSES, default: "active", index: true },
    decisionRole: String,
    influenceLevel: { type: String, enum: INFLUENCE_LEVELS },
    relationshipStrength: { type: String, enum: RELATIONSHIP_STRENGTHS },
    preferredContactMethod: { type: String, enum: PREFERRED_CONTACT_METHODS },
    lastContactedAt: Date,
    nextFollowUpAt: { type: Date, index: true },
    notes: String,
    tagIds: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
    lastActivityAt: { type: Date, index: true },
    customFields: { type: Schema.Types.Mixed },
    ...auditableFields,
  },
  { timestamps: true },
);

// Either-email-or-mobile is enforced in the zod schema (shared client + server).
contactSchema.index({ firstName: "text", lastName: "text" });

export type ContactDoc = InferSchemaType<typeof contactSchema>;

export const Contact: Model<ContactDoc> =
  (models.Contact as Model<ContactDoc>) ?? model<ContactDoc>("Contact", contactSchema);
