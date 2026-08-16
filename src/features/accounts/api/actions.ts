"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard, ownerScopeFilter } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { auditSnapshot, diffFields, writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { writeTimeline } from "@/lib/timeline";
import { Account } from "@/features/accounts/model/account.model";
import {
  assignAccountSchema,
  bulkAccountSchema,
  changeAccountStatusSchema,
  createAccountSchema,
  deleteAccountSchema,
  updateAccountSchema,
} from "@/features/accounts/schema";

// Business-relevant fields diffed into the update audit entry.
const ACCOUNT_WATCHED_FIELDS = [
  "name",
  "status",
  "industry",
  "city",
  "country",
  "website",
  "mainPhone",
  "mainEmail",
  "priority",
  "notes",
  "ownerId",
] as const;

export const createAccount = action(createAccountSchema, async ({ input, user }) => {
  await guard(user, "account", "create");
  const owner = new Types.ObjectId(input.ownerId ?? user.userId);
  const account = await Account.create({
    name: input.name,
    status: input.status,
    industry: input.industry,
    city: input.city,
    country: input.country,
    website: input.website,
    mainPhone: input.mainPhone,
    mainEmail: input.mainEmail || undefined,
    priority: input.priority,
    notes: input.notes,
    ownerId: owner,
    createdById: new Types.ObjectId(user.userId),
    updatedById: new Types.ObjectId(user.userId),
  });
  const id = String(account._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Account",
    entityId: id,
    entityName: account.name,
  });
  await writeTimeline({
    type: "created",
    relatedType: "Account",
    relatedId: id,
    actorId: user.userId,
    isSystem: true,
    subject: account.name,
  });
  revalidatePath("/accounts");
  return { id };
});

export const updateAccount = action(updateAccountSchema, async ({ input, user }) => {
  const account = await Account.findById(input.id);
  if (!account || account.isDeleted) throw new NotFoundError();
  await guard(user, "account", "edit", account);
  const beforeSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(account.toObject()),
    ACCOUNT_WATCHED_FIELDS,
  );
  Object.assign(account, { ...input.patch, updatedById: new Types.ObjectId(user.userId) });
  await account.save();
  const afterSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(account.toObject()),
    ACCOUNT_WATCHED_FIELDS,
  );
  const diff = diffFields(beforeSnap, afterSnap, [...ACCOUNT_WATCHED_FIELDS]);
  const changed = Object.keys(diff.after).length > 0;
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Account",
    entityId: input.id,
    entityName: account.name,
    ...(changed ? { before: diff.before, after: diff.after } : {}),
  });
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${input.id}`);
  return { id: input.id };
});

export const changeAccountStatus = action(changeAccountStatusSchema, async ({ input, user }) => {
  const account = await Account.findById(input.id);
  if (!account || account.isDeleted) throw new NotFoundError();
  await guard(user, "account", "edit", account);
  const from = account.status;
  if (from === input.status) return { id: input.id };
  account.status = input.status;
  account.updatedById = new Types.ObjectId(user.userId);
  await account.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "statusChange",
    entityType: "Account",
    entityId: input.id,
    entityName: account.name,
    before: { status: from },
    after: { status: input.status },
  });
  await writeTimeline({
    type: "statusChange",
    relatedType: "Account",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: { from, to: input.status },
  });
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${input.id}`);
  return { id: input.id };
});

export const assignAccount = action(assignAccountSchema, async ({ input, user }) => {
  const account = await Account.findById(input.id);
  if (!account || account.isDeleted) throw new NotFoundError();
  await guard(user, "account", "assign", account);
  const from = String(account.ownerId);
  account.ownerId = new Types.ObjectId(input.ownerId);
  account.updatedById = new Types.ObjectId(user.userId);
  await account.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "assignmentChange",
    entityType: "Account",
    entityId: input.id,
    entityName: account.name,
    before: { ownerId: from },
    after: { ownerId: input.ownerId },
  });
  await writeTimeline({
    type: "assignmentChange",
    relatedType: "Account",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
  });
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${input.id}`);
  return { id: input.id };
});

export const deleteAccount = action(deleteAccountSchema, async ({ input, user }) => {
  const account = await Account.findById(input.id);
  if (!account || account.isDeleted) throw new NotFoundError();
  await guard(user, "account", "delete", account);
  account.isDeleted = true;
  account.updatedById = new Types.ObjectId(user.userId);
  await account.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Account",
    entityId: input.id,
    entityName: account.name,
  });
  revalidatePath("/accounts");
  return { id: input.id };
});

export const bulkUpdateAccounts = action(bulkAccountSchema, async ({ input, user }) => {
  const ids = input.ids.map((id) => new Types.ObjectId(id));
  // Constrain to records within the caller's access scope so a bulk op can never
  // touch rows the user couldn't edit individually.
  const scope = await ownerScopeFilter(user, "account");
  const match = { _id: { $in: ids }, isDeleted: false, ...scope } as Record<string, unknown>;
  const me = new Types.ObjectId(user.userId);
  let modified = 0;

  if (input.action === "status") {
    if (!input.status) throw new ActionError("Status is required");
    await guard(user, "account", "edit");
    const res = await Account.updateMany(match, {
      $set: { status: input.status, updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "update",
      entityType: "Account",
      entityName: `${modified} accounts`,
      after: { status: input.status },
    });
  } else if (input.action === "owner") {
    if (!input.ownerId) throw new ActionError("Owner is required");
    await guard(user, "account", "assign");
    const res = await Account.updateMany(match, {
      $set: { ownerId: new Types.ObjectId(input.ownerId), updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "assignmentChange",
      entityType: "Account",
      entityName: `${modified} accounts`,
      after: { ownerId: input.ownerId },
    });
  } else {
    await guard(user, "account", "delete");
    const res = await Account.updateMany(match, { $set: { isDeleted: true, updatedById: me } });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "delete",
      entityType: "Account",
      entityName: `${modified} accounts archived`,
    });
  }

  revalidatePath("/accounts");
  return { modified };
});

export const restoreAccount = action(deleteAccountSchema, async ({ input, user }) => {
  const account = await Account.findById(input.id);
  if (!account) throw new NotFoundError();
  await guard(user, "account", "delete", account);
  account.isDeleted = false;
  account.updatedById = new Types.ObjectId(user.userId);
  await account.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Account",
    entityId: input.id,
    entityName: account.name,
    after: { restored: true },
  });
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${input.id}`);
  return { id: input.id };
});
