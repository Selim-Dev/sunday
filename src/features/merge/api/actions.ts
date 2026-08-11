"use server";

import mongoose, { Types, type Model } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { moduleRoute } from "@/lib/routes";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Task } from "@/features/tasks/model/task.model";
import { Activity } from "@/features/activities/model/activity.model";
import { Note } from "@/features/notes/model/note.model";
import { Attachment } from "@/features/attachments/model/attachment.model";
import { mergeRecordsSchema } from "@/features/merge/schema";

const anyModel = (m: unknown) => m as Model<Record<string, unknown>>;

/**
 * Merge a duplicate record into a master: reassign every child reference from the
 * duplicate to the master, union their tags, then soft-delete the duplicate. Covers
 * Contacts and Accounts (the dedup-prone entities).
 */
export const mergeRecords = action(mergeRecordsSchema, async ({ input, user }) => {
  if (input.masterId === input.duplicateId) throw new ActionError("Cannot merge a record into itself");

  const master = new Types.ObjectId(input.masterId);
  const dup = new Types.ObjectId(input.duplicateId);
  const entityType = input.module === "contact" ? "Contact" : "Account";
  const Model = anyModel(input.module === "contact" ? Contact : Account);

  const masterDoc = await Model.findOne({ _id: master, isDeleted: false });
  const dupDoc = await Model.findOne({ _id: dup, isDeleted: false });
  if (!masterDoc || !dupDoc) throw new NotFoundError();

  // Enforce record-level scope (own/team) on BOTH records — like every other edit/delete.
  await guard(user, input.module, "edit", masterDoc as unknown as { ownerId?: unknown });
  await guard(user, input.module, "delete", dupDoc as unknown as { ownerId?: unknown });

  const dupTags = (dupDoc.tagIds as Types.ObjectId[] | undefined) ?? [];
  const me = new Types.ObjectId(user.userId);

  // Atomic: reassign every reference, union tags, then soft-delete the duplicate.
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (input.module === "contact") {
        await Opportunity.updateMany({ relatedContactId: dup }, { $set: { relatedContactId: master } }, { session });
        await Account.updateMany({ mainContactId: dup }, { $set: { mainContactId: master } }, { session });
        await Lead.updateMany({ convertedContactId: dup }, { $set: { convertedContactId: master } }, { session });
      } else {
        await Contact.updateMany({ accountId: dup }, { $set: { accountId: master } }, { session });
        await Opportunity.updateMany({ accountId: dup }, { $set: { accountId: master } }, { session });
        await Lead.updateMany({ convertedAccountId: dup }, { $set: { convertedAccountId: master } }, { session });
      }

      // Reassign polymorphic children (tasks, activities, notes, attachments).
      for (const Child of [Task, Activity, Note, Attachment]) {
        await anyModel(Child).updateMany(
          { relatedType: entityType, relatedId: dup },
          { $set: { relatedId: master } },
          { session },
        );
      }

      if (dupTags.length) {
        await Model.updateOne({ _id: master }, { $addToSet: { tagIds: { $each: dupTags } } }, { session });
      }

      await Model.updateOne({ _id: dup }, { $set: { isDeleted: true, updatedById: me } }, { session });
    });
  } finally {
    await session.endSession();
  }

  const masterName =
    input.module === "contact"
      ? `${masterDoc.firstName ?? ""} ${masterDoc.lastName ?? ""}`.trim()
      : String(masterDoc.name ?? "");

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType,
    entityId: input.masterId,
    entityName: masterName,
    after: { mergedFrom: input.duplicateId },
  });

  revalidatePath(moduleRoute(input.module));
  revalidatePath(`${moduleRoute(input.module)}/${input.masterId}`);
  revalidatePath(`${moduleRoute(input.module)}/${input.duplicateId}`);
  return { id: input.masterId };
});
