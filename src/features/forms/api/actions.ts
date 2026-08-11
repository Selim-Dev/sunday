"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { auditSnapshot, diffFields, writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { User } from "@/features/auth/model/user.model";
import { LeadForm } from "@/features/forms/model/lead-form.model";
import {
  createLeadFormSchema,
  deleteLeadFormSchema,
  toggleLeadFormSchema,
  updateLeadFormSchema,
} from "@/features/forms/schema";

const FORM_WATCHED_FIELDS = ["name", "slug", "title", "locale", "isActive", "assignToId"] as const;

// Reindex order to 0..n-1 by array position — the builder submits rows in order.
function normalizeOrder<T extends { order: number }>(fields: T[]): T[] {
  return fields.map((f, i) => ({ ...f, order: i }));
}

function rethrowSlugConflict(err: unknown): never {
  if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
    throw new ActionError("This public link is already taken", {
      fieldErrors: { slug: ["This public link is already taken"] },
    });
  }
  throw err;
}

async function assertActiveAssignee(assignToId: string): Promise<void> {
  const assignee = await User.findOne({ _id: assignToId, isActive: true }).select("_id").lean();
  if (!assignee) {
    throw new ActionError("Please pick an active user", {
      fieldErrors: { assignToId: ["Please pick an active user"] },
    });
  }
}

export const createLeadForm = action(createLeadFormSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  await assertActiveAssignee(input.assignToId);
  try {
    const form = await LeadForm.create({
      ...input,
      fields: normalizeOrder(input.fields),
      assignToId: new Types.ObjectId(input.assignToId),
      createdById: new Types.ObjectId(user.userId),
      updatedById: new Types.ObjectId(user.userId),
    });
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "create",
      entityType: "LeadForm",
      entityId: String(form._id),
      entityName: form.name,
      after: { slug: form.slug, isActive: form.isActive },
    });
    revalidatePath("/admin/forms");
    return { id: String(form._id) };
  } catch (err) {
    rethrowSlugConflict(err);
  }
});

export const updateLeadForm = action(updateLeadFormSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const form = await LeadForm.findById(input.id);
  if (!form) throw new NotFoundError();
  await assertActiveAssignee(input.patch.assignToId);

  const beforeSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(form.toObject()),
    FORM_WATCHED_FIELDS,
  );
  Object.assign(form, {
    ...input.patch,
    fields: normalizeOrder(input.patch.fields),
    assignToId: new Types.ObjectId(input.patch.assignToId),
    updatedById: new Types.ObjectId(user.userId),
  });
  try {
    await form.save();
  } catch (err) {
    rethrowSlugConflict(err);
  }

  const afterSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(form.toObject()),
    FORM_WATCHED_FIELDS,
  );
  const diff = diffFields(beforeSnap, afterSnap, [...FORM_WATCHED_FIELDS]);
  const changed = Object.keys(diff.after).length > 0;
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "LeadForm",
    entityId: input.id,
    entityName: form.name,
    ...(changed ? { before: diff.before, after: diff.after } : {}),
  });

  revalidatePath("/admin/forms");
  return { id: input.id };
});

export const toggleLeadForm = action(toggleLeadFormSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const form = await LeadForm.findById(input.id);
  if (!form) throw new NotFoundError();

  const before = form.isActive;
  form.isActive = input.isActive;
  form.updatedById = new Types.ObjectId(user.userId);
  await form.save();

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "LeadForm",
    entityId: input.id,
    entityName: form.name,
    before: { isActive: before },
    after: { isActive: input.isActive },
  });

  revalidatePath("/admin/forms");
  return { id: input.id };
});

export const deleteLeadForm = action(deleteLeadFormSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const form = await LeadForm.findById(input.id).select("name").lean();
  if (!form) throw new NotFoundError();

  // Hard delete — config doc, AutomationRule precedent. Captured leads are kept.
  await LeadForm.deleteOne({ _id: new Types.ObjectId(input.id) });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "LeadForm",
    entityId: input.id,
    entityName: form.name,
  });

  revalidatePath("/admin/forms");
  return { id: input.id };
});
