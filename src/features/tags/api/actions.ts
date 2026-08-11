"use server";

import { Types, type Model } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ActionError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { can } from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";
import { moduleRoute } from "@/lib/routes";
import type { ModuleKey } from "@/config/rbac.config";

const TAGGABLE_MODULES: ModuleKey[] = ["lead", "contact", "account", "opportunity"];
import { Tag } from "@/features/tags/model/tag.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import {
  bulkAddTagSchema,
  createTagSchema,
  deleteTagSchema,
  setRecordTagsSchema,
  updateTagSchema,
  type TaggableModule,
} from "@/features/tags/schema";

const MODELS: Record<TaggableModule, Model<unknown>> = {
  lead: Lead as unknown as Model<unknown>,
  contact: Contact as unknown as Model<unknown>,
  account: Account as unknown as Model<unknown>,
  opportunity: Opportunity as unknown as Model<unknown>,
};

export const createTag = action(createTagSchema, async ({ input, user }) => {
  // Inline tag creation is available to anyone who can tag a record (edit on any
  // taggable module) — read-only roles cannot create tags.
  if (!TAGGABLE_MODULES.some((m) => can(user.permissions, m, "edit"))) {
    throw new ForbiddenError();
  }
  const existing = await Tag.findOne({ name: input.name }).lean();
  if (existing) return { id: String(existing._id), name: existing.name as string, color: existing.color as string };
  const tag = await Tag.create({
    name: input.name,
    color: input.color,
    createdById: new Types.ObjectId(user.userId),
  });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Tag",
    entityId: String(tag._id),
    entityName: tag.name,
  });
  return { id: String(tag._id), name: tag.name, color: tag.color };
});

const NAME_EXISTS = "A tag with this name already exists";

export const updateTag = action(updateTagSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const tag = await Tag.findById(input.id);
  if (!tag) throw new NotFoundError();
  const before = { name: tag.name, color: tag.color };
  if (input.patch.name && input.patch.name !== tag.name) {
    const dup = await Tag.findOne({ name: input.patch.name, _id: { $ne: tag._id } }).lean();
    if (dup) throw new ActionError(NAME_EXISTS, { fieldErrors: { name: [NAME_EXISTS] } });
    tag.name = input.patch.name;
  }
  if (input.patch.color) tag.color = input.patch.color;
  try {
    await tag.save();
  } catch (err) {
    // Race safety on the unique name index.
    if ((err as { code?: number })?.code === 11000) {
      throw new ActionError(NAME_EXISTS, { fieldErrors: { name: [NAME_EXISTS] } });
    }
    throw err;
  }
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Tag",
    entityId: input.id,
    entityName: tag.name,
    before,
    after: { name: tag.name, color: tag.color },
  });
  revalidatePath("/admin/settings");
  return { id: input.id };
});

export const deleteTag = action(deleteTagSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const tag = await Tag.findById(input.id);
  if (!tag) throw new NotFoundError();
  const tagId = new Types.ObjectId(input.id);
  // $pull from every taggable collection FIRST, delete the doc last: pulls are
  // idempotent, so a mid-way failure leaves the Tag intact and the action can
  // simply be retried — records never point at a vanished tag with no recovery
  // path. Archived records are cleaned too (no isDeleted filter), deliberately.
  for (const Model of Object.values(MODELS)) {
    await Model.updateMany({ tagIds: tagId }, { $pull: { tagIds: tagId } });
  }
  await Tag.deleteOne({ _id: tagId });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Tag",
    entityId: input.id,
    entityName: tag.name,
  });
  revalidatePath("/admin/settings");
  return { id: input.id };
});

export const setRecordTags = action(setRecordTagsSchema, async ({ input, user }) => {
  const Model = MODELS[input.module];
  if (!Model) throw new ActionError("Unknown module");
  await guard(user, input.module as ModuleKey, "edit");
  await Model.updateOne(
    { _id: new Types.ObjectId(input.id) },
    {
      $set: {
        tagIds: input.tagIds.map((id) => new Types.ObjectId(id)),
        updatedById: new Types.ObjectId(user.userId),
      },
    },
  );
  revalidatePath(`${moduleRoute(input.module)}/${input.id}`);
  revalidatePath(moduleRoute(input.module));
  return { id: input.id };
});

export const bulkAddTag = action(bulkAddTagSchema, async ({ input, user }) => {
  const Model = MODELS[input.module];
  if (!Model) throw new ActionError("Unknown module");
  await guard(user, input.module as ModuleKey, "edit");
  const res = await Model.updateMany(
    { _id: { $in: input.ids.map((id) => new Types.ObjectId(id)) } },
    { $addToSet: { tagIds: new Types.ObjectId(input.tagId) } },
  );
  revalidatePath(moduleRoute(input.module));
  return { modified: res.modifiedCount };
});
