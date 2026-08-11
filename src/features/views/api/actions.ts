"use server";

import { Types } from "mongoose";
import { action } from "@/server/action-client";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/rbac";
import { SavedView } from "@/features/views/model/saved-view.model";
import {
  createSavedViewSchema,
  deleteSavedViewSchema,
  renameSavedViewSchema,
  setSavedViewDefaultSchema,
  setSavedViewSharedSchema,
} from "@/features/views/schema";

// Saved views are personal workspace config, not business data — no audit and no
// revalidatePath (the client invalidates the ["saved-views", module] query).

// Rename/share/delete: the owner, or an admin moderating shared clutter.
async function findOwnedOrAdmin(id: string, user: SessionUser) {
  const doc = await SavedView.findById(id);
  if (!doc) throw new NotFoundError();
  const isOwner = String(doc.userId) === user.userId;
  if (!isOwner && !can(user.permissions, "admin", "manageSettings")) throw new ForbiddenError();
  return doc;
}

export const createSavedView = action(createSavedViewSchema, async ({ input, user }) => {
  const doc = await SavedView.create({
    userId: new Types.ObjectId(user.userId),
    module: input.module,
    name: input.name,
    config: { query: input.query },
  });
  return { id: String(doc._id) };
});

export const renameSavedView = action(renameSavedViewSchema, async ({ input, user }) => {
  const doc = await findOwnedOrAdmin(input.id, user);
  doc.name = input.name;
  await doc.save();
  return { id: input.id };
});

export const setSavedViewShared = action(setSavedViewSharedSchema, async ({ input, user }) => {
  const doc = await findOwnedOrAdmin(input.id, user);
  doc.isShared = input.isShared;
  await doc.save();
  return { id: input.id };
});

export const setSavedViewDefault = action(setSavedViewDefaultSchema, async ({ input, user }) => {
  const doc = await SavedView.findById(input.id);
  if (!doc) throw new NotFoundError();
  // Defaults are personal and owner-scoped: only the owner may default a view.
  if (String(doc.userId) !== user.userId) throw new ForbiddenError();
  if (input.isDefault) {
    // One default per (user, module); last write wins on races — acceptable for
    // a personal preference.
    await SavedView.updateMany(
      { userId: doc.userId, module: doc.module, _id: { $ne: doc._id } },
      { $set: { isDefault: false } },
    );
  }
  doc.isDefault = input.isDefault;
  await doc.save();
  return { id: input.id };
});

export const deleteSavedView = action(deleteSavedViewSchema, async ({ input, user }) => {
  const doc = await findOwnedOrAdmin(input.id, user);
  await doc.deleteOne();
  return { id: input.id };
});
