import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { TAG_COLORS } from "@/features/tags/constants";

export { TAG_COLORS, type TagColor } from "@/features/tags/constants";

const tagSchema = new Schema(
  {
    name: { type: String, required: true },
    color: { type: String, enum: TAG_COLORS, default: "steel" },
    createdById: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

tagSchema.index({ name: 1 }, { unique: true });

export type TagDoc = InferSchemaType<typeof tagSchema>;

export const Tag: Model<TagDoc> =
  (models.Tag as Model<TagDoc>) ?? model<TagDoc>("Tag", tagSchema);
