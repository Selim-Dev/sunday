import "server-only";
import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { RELATED_TYPES } from "@/lib/model";

const favoriteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    entityType: { type: String, enum: RELATED_TYPES, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    label: String,
  },
  { timestamps: true },
);

favoriteSchema.index({ userId: 1, entityType: 1, entityId: 1 }, { unique: true });
favoriteSchema.index({ userId: 1, createdAt: -1 });

export type FavoriteDoc = InferSchemaType<typeof favoriteSchema>;

export const Favorite: Model<FavoriteDoc> =
  (models.Favorite as Model<FavoriteDoc>) ?? model<FavoriteDoc>("Favorite", favoriteSchema);
