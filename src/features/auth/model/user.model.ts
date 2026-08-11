import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LOCALES } from "@/lib/i18n/config";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true, index: true },
    managerId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    teamId: { type: Schema.Types.ObjectId, ref: "Team", index: true },
    title: String,
    isActive: { type: Boolean, default: true, index: true },
    locale: { type: String, enum: LOCALES, default: "en" },
    lastLoginAt: Date,
    // Stamped on password reset. Sessions issued before this are stale; full global JWT
    // invalidation is bounded by SESSION_MAX_AGE (documented in the README security notes).
    passwordChangedAt: Date,
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> =
  (models.User as Model<UserDoc>) ?? model<UserDoc>("User", userSchema);
