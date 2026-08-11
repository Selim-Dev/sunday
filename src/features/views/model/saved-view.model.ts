import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const savedViewSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    module: { type: String, required: true, index: true },
    name: { type: String, required: true },
    // { filters: Record<string,string>, sort?, columns?: string[], density?, view?: 'table'|'board' }
    config: { type: Schema.Types.Mixed, default: {} },
    isShared: { type: Boolean, default: false },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);

savedViewSchema.index({ userId: 1, module: 1 });

export type SavedViewDoc = InferSchemaType<typeof savedViewSchema>;

export const SavedView: Model<SavedViewDoc> =
  (models.SavedView as Model<SavedViewDoc>) ??
  model<SavedViewDoc>("SavedView", savedViewSchema);
