"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard, ownerScopeFilter } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { auditSnapshot, diffFields, writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { writeTimeline } from "@/lib/timeline";
import { Contact } from "@/features/contacts/model/contact.model";
import {
  assignContactSchema,
  bulkContactSchema,
  changeContactStatusSchema,
  createContactSchema,
  deleteContactSchema,
  updateContactSchema,
} from "@/features/contacts/schema";

function oid(id?: string) {
  return id ? new Types.ObjectId(id) : undefined;
}

/**
 * A contact's employer is either a linked Account or a hand-typed name, never
 * both — a linked Account always wins, so the two can't drift apart.
 */
function companyOf(input: { accountId?: string; companyName?: string }) {
  return input.accountId ? undefined : input.companyName?.trim() || undefined;
}

// Business-relevant fields diffed into the update audit entry.
const CONTACT_WATCHED_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "mobile",
  "accountId",
  "companyName",
  "jobTitle",
  "department",
  "officePhone",
  "city",
  "country",
  "contactType",
  "status",
  "decisionRole",
  "influenceLevel",
  "relationshipStrength",
  "preferredContactMethod",
  "notes",
  "ownerId",
] as const;

export const createContact = action(createContactSchema, async ({ input, user }) => {
  await guard(user, "contact", "create");
  const owner = new Types.ObjectId(input.ownerId ?? user.userId);
  const contact = await Contact.create({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email || undefined,
    mobile: input.mobile || undefined,
    accountId: oid(input.accountId),
    companyName: companyOf(input),
    jobTitle: input.jobTitle,
    department: input.department,
    officePhone: input.officePhone,
    city: input.city,
    country: input.country,
    contactType: input.contactType,
    status: input.status,
    decisionRole: input.decisionRole,
    influenceLevel: input.influenceLevel,
    relationshipStrength: input.relationshipStrength,
    preferredContactMethod: input.preferredContactMethod,
    notes: input.notes,
    ownerId: owner,
    createdById: new Types.ObjectId(user.userId),
    updatedById: new Types.ObjectId(user.userId),
  });
  const id = String(contact._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Contact",
    entityId: id,
    entityName: `${contact.firstName} ${contact.lastName}`,
  });
  await writeTimeline({
    type: "created",
    relatedType: "Contact",
    relatedId: id,
    actorId: user.userId,
    isSystem: true,
    subject: `${contact.firstName} ${contact.lastName}`,
  });
  revalidatePath("/contacts");
  return { id };
});

export const updateContact = action(updateContactSchema, async ({ input, user }) => {
  const contact = await Contact.findById(input.id);
  if (!contact || contact.isDeleted) throw new NotFoundError();
  await guard(user, "contact", "edit", contact);
  const beforeSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(contact.toObject()),
    CONTACT_WATCHED_FIELDS,
  );
  const patch = { ...input.patch } as Record<string, unknown>;
  if ("accountId" in patch) patch.accountId = oid(input.patch.accountId);
  // Keep the account/company pair exclusive on edit too: a patch touching
  // either key settles both, against the account the contact ends up with.
  if ("accountId" in patch || "companyName" in patch) {
    const accountId =
      "accountId" in patch
        ? input.patch.accountId
        : contact.accountId
          ? String(contact.accountId)
          : undefined;
    patch.companyName = companyOf({ accountId, companyName: input.patch.companyName });
  }
  Object.assign(contact, patch, { updatedById: new Types.ObjectId(user.userId) });
  await contact.save();
  const afterSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(contact.toObject()),
    CONTACT_WATCHED_FIELDS,
  );
  const diff = diffFields(beforeSnap, afterSnap, [...CONTACT_WATCHED_FIELDS]);
  const changed = Object.keys(diff.after).length > 0;
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Contact",
    entityId: input.id,
    entityName: `${contact.firstName} ${contact.lastName}`,
    ...(changed ? { before: diff.before, after: diff.after } : {}),
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${input.id}`);
  return { id: input.id };
});

export const changeContactStatus = action(changeContactStatusSchema, async ({ input, user }) => {
  const contact = await Contact.findById(input.id);
  if (!contact || contact.isDeleted) throw new NotFoundError();
  await guard(user, "contact", "edit", contact);
  const from = contact.status;
  if (from === input.status) return { id: input.id };
  contact.status = input.status;
  contact.updatedById = new Types.ObjectId(user.userId);
  await contact.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "statusChange",
    entityType: "Contact",
    entityId: input.id,
    entityName: `${contact.firstName} ${contact.lastName}`,
    before: { status: from },
    after: { status: input.status },
  });
  await writeTimeline({
    type: "statusChange",
    relatedType: "Contact",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: { from, to: input.status },
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${input.id}`);
  return { id: input.id };
});

export const assignContact = action(assignContactSchema, async ({ input, user }) => {
  const contact = await Contact.findById(input.id);
  if (!contact || contact.isDeleted) throw new NotFoundError();
  await guard(user, "contact", "assign", contact);
  const from = String(contact.ownerId);
  contact.ownerId = new Types.ObjectId(input.ownerId);
  contact.updatedById = new Types.ObjectId(user.userId);
  await contact.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "assignmentChange",
    entityType: "Contact",
    entityId: input.id,
    entityName: `${contact.firstName} ${contact.lastName}`,
    before: { ownerId: from },
    after: { ownerId: input.ownerId },
  });
  await writeTimeline({
    type: "assignmentChange",
    relatedType: "Contact",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${input.id}`);
  return { id: input.id };
});

export const deleteContact = action(deleteContactSchema, async ({ input, user }) => {
  const contact = await Contact.findById(input.id);
  if (!contact || contact.isDeleted) throw new NotFoundError();
  await guard(user, "contact", "delete", contact);
  contact.isDeleted = true;
  contact.updatedById = new Types.ObjectId(user.userId);
  await contact.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Contact",
    entityId: input.id,
    entityName: `${contact.firstName} ${contact.lastName}`,
  });
  revalidatePath("/contacts");
  return { id: input.id };
});

export const bulkUpdateContacts = action(bulkContactSchema, async ({ input, user }) => {
  const ids = input.ids.map((id) => new Types.ObjectId(id));
  // Constrain to records within the caller's access scope so a bulk op can never
  // touch rows the user couldn't edit individually.
  const scope = await ownerScopeFilter(user, "contact");
  const match = { _id: { $in: ids }, isDeleted: false, ...scope } as Record<string, unknown>;
  const me = new Types.ObjectId(user.userId);
  let modified = 0;

  if (input.action === "status") {
    if (!input.status) throw new ActionError("Status is required");
    await guard(user, "contact", "edit");
    const res = await Contact.updateMany(match, { $set: { status: input.status, updatedById: me } });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "update",
      entityType: "Contact",
      entityName: `${modified} contacts`,
      after: { status: input.status },
    });
  } else if (input.action === "owner") {
    if (!input.ownerId) throw new ActionError("Owner is required");
    await guard(user, "contact", "assign");
    const res = await Contact.updateMany(match, {
      $set: { ownerId: new Types.ObjectId(input.ownerId), updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "assignmentChange",
      entityType: "Contact",
      entityName: `${modified} contacts`,
      after: { ownerId: input.ownerId },
    });
  } else {
    await guard(user, "contact", "delete");
    const res = await Contact.updateMany(match, { $set: { isDeleted: true, updatedById: me } });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "delete",
      entityType: "Contact",
      entityName: `${modified} contacts archived`,
    });
  }

  revalidatePath("/contacts");
  return { modified };
});

export const restoreContact = action(deleteContactSchema, async ({ input, user }) => {
  const contact = await Contact.findById(input.id);
  if (!contact) throw new NotFoundError();
  await guard(user, "contact", "delete", contact);
  contact.isDeleted = false;
  contact.updatedById = new Types.ObjectId(user.userId);
  await contact.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Contact",
    entityId: input.id,
    entityName: `${contact.firstName} ${contact.lastName}`,
    after: { restored: true },
  });
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${input.id}`);
  return { id: input.id };
});
