"use server";

import { Types } from "mongoose";
import { action } from "@/server/action-client";
import { ActionError } from "@/lib/errors";
import { Favorite } from "@/features/favorites/model/favorite.model";
import { toggleFavoriteSchema } from "@/features/favorites/schema";

const MAX_FAVORITES = 20;

// Personal bookmarks keyed by userId — no module guard/audit; record access is
// enforced where records are actually read.
export const toggleFavorite = action(toggleFavoriteSchema, async ({ input, user }) => {
  const userId = new Types.ObjectId(user.userId);
  const entityId = new Types.ObjectId(input.entityId);
  const existing = await Favorite.findOne({ userId, entityType: input.entityType, entityId });
  if (existing) {
    await Favorite.deleteOne({ _id: existing._id });
    return { favorited: false };
  }
  const count = await Favorite.countDocuments({ userId });
  if (count >= MAX_FAVORITES) {
    throw new ActionError(`You can pin up to ${MAX_FAVORITES} items`);
  }
  try {
    await Favorite.create({ userId, entityType: input.entityType, entityId, label: input.label });
  } catch (err) {
    // Double-click race on the unique index — the pin already exists.
    if ((err as { code?: number }).code !== 11000) throw err;
  }
  return { favorited: true };
});
