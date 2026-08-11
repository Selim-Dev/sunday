import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { auditableFields } from "@/lib/model";
import { ACCOUNT_STATUSES, PRIORITIES } from "@/lib/enums";

const accountSchema = new Schema(
  {
    name: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ACCOUNT_STATUSES,
      default: "prospect",
      required: true,
      index: true,
    },
    industry: String,
    city: String,
    country: String,
    website: String,
    mainPhone: String,
    mainEmail: { type: String, lowercase: true, trim: true },
    mainContactId: { type: Schema.Types.ObjectId, ref: "Contact" },
    priority: { type: String, enum: PRIORITIES },
    notes: String,
    tagIds: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
    lastActivityAt: { type: Date, index: true },
    customFields: { type: Schema.Types.Mixed },
    ...auditableFields,
  },
  { timestamps: true },
);

accountSchema.index({ name: "text" });
accountSchema.index({ ownerId: 1, status: 1 });

export type AccountDoc = InferSchemaType<typeof accountSchema>;

export const Account: Model<AccountDoc> =
  (models.Account as Model<AccountDoc>) ?? model<AccountDoc>("Account", accountSchema);
