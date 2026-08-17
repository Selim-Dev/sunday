"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard, ownerScopeFilter } from "@/server/guard";
import { assertApproved, getApprovalRules } from "@/server/approval-gate";
import { ActionError, NotFoundError } from "@/lib/errors";
import { auditSnapshot, diffFields, writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { writeTimeline } from "@/lib/timeline";
import { notify } from "@/lib/notify";
import { leadAutomationSnapshot, runAutomations } from "@/server/automations";
import { Lead } from "@/features/leads/model/lead.model";
import { computeLeadScore } from "@/features/leads/scoring";
import {
  assignLeadSchema,
  bulkLeadSchema,
  changeLeadStatusSchema,
  createLeadSchema,
  deleteLeadSchema,
  updateLeadSchema,
} from "@/features/leads/schema";

function toDate(value?: string) {
  return value ? new Date(value) : undefined;
}

// Business-relevant fields diffed into the update audit entry (raw `score` is
// noise; `status` only changes via changeLeadStatus, which already diffs).
const LEAD_WATCHED_FIELDS = [
  "name",
  "companyName",
  "contactPerson",
  "email",
  "mobile",
  "source",
  "sourceOther",
  "assignedById",
  "jobTitle",
  "city",
  "country",
  "industry",
  "priority",
  "estimatedValue",
  "expectedRequirement",
  "nextFollowUpAt",
  "interestLevel",
  "qualificationNotes",
  "scoreBand",
] as const;

export const createLead = action(createLeadSchema, async ({ input, user }) => {
  await guard(user, "lead", "create");
  const ownerId = input.ownerId ?? user.userId;
  const scored = computeLeadScore(input);

  const lead = await Lead.create({
    score: scored.score,
    scoreBand: scored.band,
    name: input.name,
    companyName: input.companyName,
    contactPerson: input.contactPerson,
    email: input.email || undefined,
    mobile: input.mobile || undefined,
    status: input.status,
    source: input.source,
    sourceOther: input.source === "other" ? input.sourceOther : undefined,
    assignedById:
      input.status === "assigned" && input.assignedById
        ? new Types.ObjectId(input.assignedById)
        : undefined,
    jobTitle: input.jobTitle,
    city: input.city,
    country: input.country,
    industry: input.industry,
    priority: input.priority,
    estimatedValue: input.estimatedValue,
    expectedRequirement: input.expectedRequirement,
    nextFollowUpAt: toDate(input.nextFollowUpAt),
    interestLevel: input.interestLevel,
    qualificationNotes: input.qualificationNotes,
    ownerId: new Types.ObjectId(ownerId),
    createdById: new Types.ObjectId(user.userId),
    updatedById: new Types.ObjectId(user.userId),
  });

  const id = String(lead._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Lead",
    entityId: id,
    entityName: lead.name,
    after: { status: lead.status },
  });
  await writeTimeline({
    type: "created",
    relatedType: "Lead",
    relatedId: id,
    actorId: user.userId,
    isSystem: true,
    subject: lead.name,
  });
  if (ownerId !== user.userId) {
    await notify({
      userId: ownerId,
      type: "leadAssigned",
      title: `Lead assigned: ${lead.name}`,
      relatedType: "Lead",
      relatedId: id,
    });
  }

  await runAutomations({
    event: "created",
    module: "lead",
    recordId: id,
    record: leadAutomationSnapshot(lead),
    actorId: user.userId,
  });

  revalidatePath("/leads");
  return { id };
});

export const updateLead = action(updateLeadSchema, async ({ input, user }) => {
  const lead = await Lead.findById(input.id);
  if (!lead || lead.isDeleted) throw new NotFoundError();
  await guard(user, "lead", "edit", lead);

  const beforeSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(lead.toObject()),
    LEAD_WATCHED_FIELDS,
  );
  // `sourceOther` only means anything while the source is "other" — drop it when the
  // source moves away, so a stale detail can't linger on the record.
  const nextSource = input.patch.source ?? lead.source;
  Object.assign(lead, {
    ...input.patch,
    nextFollowUpAt:
      input.patch.nextFollowUpAt !== undefined
        ? toDate(input.patch.nextFollowUpAt)
        : lead.nextFollowUpAt,
    sourceOther:
      nextSource === "other" ? (input.patch.sourceOther ?? lead.sourceOther) : undefined,
    // Deliberately NOT gated on status here: the form saves the patch before it calls
    // changeLeadStatus, so `lead.status` is still the pre-change value at this point and
    // gating would wipe the value on the very edit that sets it. changeLeadStatus owns
    // clearing it when the status moves away from "assigned".
    assignedById: input.patch.assignedById
      ? new Types.ObjectId(input.patch.assignedById)
      : lead.assignedById,
    updatedById: new Types.ObjectId(user.userId),
  });
  const rescored = computeLeadScore(lead);
  lead.score = rescored.score;
  lead.scoreBand = rescored.band;
  await lead.save();

  const afterSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(lead.toObject()),
    LEAD_WATCHED_FIELDS,
  );
  const diff = diffFields(beforeSnap, afterSnap, [...LEAD_WATCHED_FIELDS]);
  const changed = Object.keys(diff.after).length > 0;
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Lead",
    entityId: input.id,
    entityName: lead.name,
    ...(changed ? { before: diff.before, after: diff.after } : {}),
  });

  revalidatePath("/leads");
  revalidatePath(`/leads/${input.id}`);
  return { id: input.id };
});

export const changeLeadStatus = action(changeLeadStatusSchema, async ({ input, user }) => {
  const lead = await Lead.findById(input.id);
  if (!lead || lead.isDeleted) throw new NotFoundError();
  await guard(user, "lead", "edit", lead);

  const from = lead.status;
  if (from === input.status) return { id: input.id };
  // The status dropdown includes "converted" — a status-only conversion must
  // clear the same gate as the Convert dialog or the rule is bypassable.
  if (input.status === "converted") {
    await assertApproved(user, {
      kind: "leadConversion",
      recordId: input.id,
      ownerId: lead.ownerId,
    });
  }
  lead.status = input.status;
  // "Assigned by" only describes an assigned lead — drop it once the lead moves on.
  if (input.status !== "assigned") lead.assignedById = undefined;
  lead.updatedById = new Types.ObjectId(user.userId);
  await lead.save();

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "statusChange",
    entityType: "Lead",
    entityId: input.id,
    entityName: lead.name,
    before: { status: from },
    after: { status: input.status },
  });
  await writeTimeline({
    type: "statusChange",
    relatedType: "Lead",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: { from, to: input.status },
  });

  await runAutomations({
    event: "statusChanged",
    module: "lead",
    recordId: input.id,
    record: leadAutomationSnapshot(lead),
    actorId: user.userId,
  });

  revalidatePath("/leads");
  revalidatePath(`/leads/${input.id}`);
  return { id: input.id };
});

export const assignLead = action(assignLeadSchema, async ({ input, user }) => {
  const lead = await Lead.findById(input.id);
  if (!lead || lead.isDeleted) throw new NotFoundError();
  await guard(user, "lead", "assign", lead);

  const from = String(lead.ownerId);
  lead.ownerId = new Types.ObjectId(input.ownerId);
  lead.updatedById = new Types.ObjectId(user.userId);
  if (lead.status === "new") lead.status = "assigned";
  await lead.save();

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "assignmentChange",
    entityType: "Lead",
    entityId: input.id,
    entityName: lead.name,
    before: { ownerId: from },
    after: { ownerId: input.ownerId },
  });
  await writeTimeline({
    type: "assignmentChange",
    relatedType: "Lead",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
  });
  if (input.ownerId !== user.userId) {
    await notify({
      userId: input.ownerId,
      type: "leadAssigned",
      title: `Lead assigned: ${lead.name}`,
      relatedType: "Lead",
      relatedId: input.id,
    });
  }

  revalidatePath("/leads");
  revalidatePath(`/leads/${input.id}`);
  return { id: input.id };
});

export const deleteLead = action(deleteLeadSchema, async ({ input, user }) => {
  const lead = await Lead.findById(input.id);
  if (!lead || lead.isDeleted) throw new NotFoundError();
  await guard(user, "lead", "delete", lead);

  lead.isDeleted = true;
  lead.updatedById = new Types.ObjectId(user.userId);
  await lead.save();

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Lead",
    entityId: input.id,
    entityName: lead.name,
  });

  revalidatePath("/leads");
  return { id: input.id };
});

export const restoreLead = action(deleteLeadSchema, async ({ input, user }) => {
  const lead = await Lead.findById(input.id);
  if (!lead) throw new NotFoundError();
  await guard(user, "lead", "delete", lead);
  lead.isDeleted = false;
  lead.updatedById = new Types.ObjectId(user.userId);
  await lead.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Lead",
    entityId: input.id,
    entityName: lead.name,
    after: { restored: true },
  });
  revalidatePath("/leads");
  revalidatePath(`/leads/${input.id}`);
  return { id: input.id };
});

export const bulkUpdateLeads = action(bulkLeadSchema, async ({ input, user }) => {
  const ids = input.ids.map((id) => new Types.ObjectId(id));
  // Constrain to records within the caller's access scope so a bulk op can never
  // touch rows the user couldn't edit individually.
  const scope = await ownerScopeFilter(user, "lead");
  const match = { _id: { $in: ids }, isDeleted: false, ...scope } as Record<string, unknown>;
  const me = new Types.ObjectId(user.userId);
  let modified = 0;

  if (input.action === "status") {
    if (!input.status) throw new ActionError("Status is required");
    await guard(user, "lead", "edit");
    // Bulk conversion bypasses per-record approvals, so it is blocked outright
    // for non-admins whenever the conversion rule is on (mirrors bulk win/loss).
    if (input.status === "converted") {
      const rules = await getApprovalRules();
      if (rules.leadConversion.enabled && user.roleKey !== "admin") {
        throw new ActionError(
          "Bulk conversion is disabled while conversion approval is enforced. Convert leads individually.",
        );
      }
    }
    const res = await Lead.updateMany(match, { $set: { status: input.status, updatedById: me } });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "update",
      entityType: "Lead",
      entityName: `${modified} leads`,
      after: { status: input.status },
    });
  } else if (input.action === "owner") {
    if (!input.ownerId) throw new ActionError("Owner is required");
    await guard(user, "lead", "assign");
    const res = await Lead.updateMany(match, {
      $set: { ownerId: new Types.ObjectId(input.ownerId), updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "assignmentChange",
      entityType: "Lead",
      entityName: `${modified} leads`,
      after: { ownerId: input.ownerId },
    });
    if (modified > 0 && input.ownerId !== user.userId) {
      await notify({
        userId: input.ownerId,
        type: "leadAssigned",
        title: `${modified} leads assigned to you`,
      });
    }
  } else {
    await guard(user, "lead", "delete");
    const res = await Lead.updateMany(match, { $set: { isDeleted: true, updatedById: me } });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "delete",
      entityType: "Lead",
      entityName: `${modified} leads archived`,
    });
  }

  revalidatePath("/leads");
  return { modified };
});
