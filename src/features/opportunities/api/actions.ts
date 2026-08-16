"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard, ownerScopeFilter } from "@/server/guard";
import { assertApproved, getApprovalRules, requiresApproval } from "@/server/approval-gate";
import { ActionError, NotFoundError } from "@/lib/errors";
import { auditSnapshot, diffFields, writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { writeTimeline } from "@/lib/timeline";
import { opportunityAutomationSnapshot, runAutomations } from "@/server/automations";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import {
  assignOpportunitySchema,
  bulkOpportunitySchema,
  createOpportunitySchema,
  deleteOpportunitySchema,
  markLostSchema,
  markWonSchema,
  moveStageSchema,
  updateOpportunitySchema,
} from "@/features/opportunities/schema";

function oid(id?: string) {
  return id ? new Types.ObjectId(id) : undefined;
}

// Business-relevant fields diffed into the update audit entry.
const OPPORTUNITY_WATCHED_FIELDS = [
  "name",
  "stage",
  "estimatedValue",
  "expectedCloseDate",
  "probability",
  "source",
  "priority",
  "description",
  "nextStep",
  "ownerId",
] as const;

export const createOpportunity = action(createOpportunitySchema, async ({ input, user }) => {
  await guard(user, "opportunity", "create");
  const owner = new Types.ObjectId(input.ownerId ?? user.userId);
  const createdClosed = input.stage === "won" || input.stage === "lost";
  // No record exists yet, so no approval can reference it — creating straight
  // at won/lost is reserved for gate-exempt callers while the rule is on.
  if (
    createdClosed &&
    (await requiresApproval(user, {
      kind: "winLoss",
      recordId: "",
      estimatedValue: input.estimatedValue,
      ownerId: owner,
    }))
  ) {
    throw new ActionError(
      "Deals at or above the approval threshold cannot be created as closed. Create it open, then close it with an approval.",
    );
  }
  const opp = await Opportunity.create({
    name: input.name,
    accountId: new Types.ObjectId(input.accountId),
    stage: input.stage,
    estimatedValue: input.estimatedValue,
    expectedCloseDate: new Date(input.expectedCloseDate),
    relatedContactId: oid(input.relatedContactId),
    probability: input.probability,
    source: input.source,
    priority: input.priority,
    description: input.description,
    nextStep: input.nextStep,
    stageEnteredAt: new Date(),
    closedDate: createdClosed ? new Date() : undefined,
    ownerId: owner,
    createdById: new Types.ObjectId(user.userId),
    updatedById: new Types.ObjectId(user.userId),
  });
  const id = String(opp._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Opportunity",
    entityId: id,
    entityName: opp.name,
  });
  await writeTimeline({
    type: "created",
    relatedType: "Opportunity",
    relatedId: id,
    actorId: user.userId,
    isSystem: true,
    subject: opp.name,
  });
  revalidatePath("/opportunities");
  return { id };
});

export const updateOpportunity = action(updateOpportunitySchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp || opp.isDeleted) throw new NotFoundError();
  await guard(user, "opportunity", "edit", opp);
  // The edit form can also close a deal; gate it with the patched value so a
  // raise-value-and-close single edit cannot slip under a stale approval.
  // Raising the value of an already-closed deal is gated too — otherwise
  // lower → close ungated → raise would step around the threshold entirely.
  const nextStage = input.patch.stage;
  const from = opp.stage;
  const closing = nextStage != null && (nextStage === "won" || nextStage === "lost") && nextStage !== from;
  const staysClosed = (from === "won" || from === "lost") && (nextStage == null || nextStage === from);
  const raisingClosedValue =
    staysClosed && input.patch.estimatedValue != null && input.patch.estimatedValue > opp.estimatedValue;
  if (closing || raisingClosedValue) {
    await assertApproved(user, {
      kind: "winLoss",
      recordId: input.id,
      estimatedValue: input.patch.estimatedValue ?? opp.estimatedValue,
      ownerId: opp.ownerId,
    });
  }
  const beforeSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(opp.toObject()),
    OPPORTUNITY_WATCHED_FIELDS,
  );
  const patch = { ...input.patch } as Record<string, unknown>;
  if ("accountId" in patch && input.patch.accountId) patch.accountId = new Types.ObjectId(input.patch.accountId);
  if ("relatedContactId" in patch) patch.relatedContactId = oid(input.patch.relatedContactId);
  if ("expectedCloseDate" in patch && input.patch.expectedCloseDate)
    patch.expectedCloseDate = new Date(input.patch.expectedCloseDate);
  // A stage change through the edit form carries the same side-effects as
  // moveOpportunityStage — otherwise closes are invisible to quota attainment.
  const stageChanged = nextStage != null && nextStage !== from;
  if (stageChanged) {
    patch.stageEnteredAt = new Date();
    if (nextStage === "won" || nextStage === "lost") patch.closedDate = new Date();
  }
  Object.assign(opp, patch, { updatedById: new Types.ObjectId(user.userId) });
  await opp.save();
  const afterSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(opp.toObject()),
    OPPORTUNITY_WATCHED_FIELDS,
  );
  const diff = diffFields(beforeSnap, afterSnap, [...OPPORTUNITY_WATCHED_FIELDS]);
  const changed = Object.keys(diff.after).length > 0;
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
    ...(changed ? { before: diff.before, after: diff.after } : {}),
  });
  if (stageChanged) {
    await writeTimeline({
      type: "stageChange",
      relatedType: "Opportunity",
      relatedId: input.id,
      actorId: user.userId,
      isSystem: true,
      meta: { from, to: nextStage },
    });
    await runAutomations({
      event: "stageChanged",
      module: "opportunity",
      recordId: input.id,
      record: opportunityAutomationSnapshot(opp, nextStage),
      actorId: user.userId,
    });
  }
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${input.id}`);
  return { id: input.id };
});

export const moveOpportunityStage = action(moveStageSchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp || opp.isDeleted) throw new NotFoundError();
  await guard(user, "opportunity", "edit", opp);
  const from = opp.stage;
  if (from === input.stage) return { id: input.id };
  if (input.stage === "won" || input.stage === "lost") {
    await assertApproved(user, {
      kind: "winLoss",
      recordId: input.id,
      estimatedValue: opp.estimatedValue,
      ownerId: opp.ownerId,
    });
  }
  opp.stage = input.stage;
  opp.stageEnteredAt = new Date();
  if (input.stage === "won" || input.stage === "lost") opp.closedDate = new Date();
  opp.updatedById = new Types.ObjectId(user.userId);
  await opp.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "stageChange",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
    before: { stage: from },
    after: { stage: input.stage },
  });
  await writeTimeline({
    type: "stageChange",
    relatedType: "Opportunity",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: { from, to: input.stage },
  });
  await runAutomations({
    event: "stageChanged",
    module: "opportunity",
    recordId: input.id,
    record: opportunityAutomationSnapshot(opp, input.stage),
    actorId: user.userId,
  });
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${input.id}`);
  return { id: input.id };
});

export const markWon = action(markWonSchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp || opp.isDeleted) throw new NotFoundError();
  await guard(user, "opportunity", "edit", opp);
  await assertApproved(user, {
    kind: "winLoss",
    recordId: input.id,
    estimatedValue: opp.estimatedValue,
    ownerId: opp.ownerId,
  });
  const from = opp.stage;
  opp.stage = "won";
  opp.closedDate = new Date();
  opp.stageEnteredAt = new Date();
  opp.updatedById = new Types.ObjectId(user.userId);
  await opp.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "stageChange",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
    before: { stage: from },
    after: { stage: "won" },
  });
  await writeTimeline({
    type: "stageChange",
    relatedType: "Opportunity",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: { from, to: "won" },
  });
  await runAutomations({
    event: "stageChanged",
    module: "opportunity",
    recordId: input.id,
    record: opportunityAutomationSnapshot(opp, "won"),
    actorId: user.userId,
  });
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${input.id}`);
  return { id: input.id };
});

export const markLost = action(markLostSchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp || opp.isDeleted) throw new NotFoundError();
  await guard(user, "opportunity", "edit", opp);
  await assertApproved(user, {
    kind: "winLoss",
    recordId: input.id,
    estimatedValue: opp.estimatedValue,
    ownerId: opp.ownerId,
  });
  const from = opp.stage;
  opp.stage = "lost";
  opp.lostReason = input.lostReason;
  opp.closedDate = new Date();
  opp.stageEnteredAt = new Date();
  opp.updatedById = new Types.ObjectId(user.userId);
  await opp.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "stageChange",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
    before: { stage: from },
    after: { stage: "lost", lostReason: input.lostReason },
  });
  await writeTimeline({
    type: "stageChange",
    relatedType: "Opportunity",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
    meta: { from, to: "lost", lostReason: input.lostReason },
  });
  await runAutomations({
    event: "stageChanged",
    module: "opportunity",
    recordId: input.id,
    record: opportunityAutomationSnapshot(opp, "lost"),
    actorId: user.userId,
  });
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${input.id}`);
  return { id: input.id };
});

export const assignOpportunity = action(assignOpportunitySchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp || opp.isDeleted) throw new NotFoundError();
  await guard(user, "opportunity", "assign", opp);
  const from = String(opp.ownerId);
  opp.ownerId = new Types.ObjectId(input.ownerId);
  opp.updatedById = new Types.ObjectId(user.userId);
  await opp.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "assignmentChange",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
    before: { ownerId: from },
    after: { ownerId: input.ownerId },
  });
  await writeTimeline({
    type: "assignmentChange",
    relatedType: "Opportunity",
    relatedId: input.id,
    actorId: user.userId,
    isSystem: true,
  });
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${input.id}`);
  return { id: input.id };
});

export const deleteOpportunity = action(deleteOpportunitySchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp || opp.isDeleted) throw new NotFoundError();
  await guard(user, "opportunity", "delete", opp);
  opp.isDeleted = true;
  opp.updatedById = new Types.ObjectId(user.userId);
  await opp.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
  });
  revalidatePath("/opportunities");
  return { id: input.id };
});

export const bulkUpdateOpportunities = action(bulkOpportunitySchema, async ({ input, user }) => {
  const ids = input.ids.map((id) => new Types.ObjectId(id));
  // Constrain to records within the caller's access scope so a bulk op can never
  // touch rows the user couldn't edit individually.
  const scope = await ownerScopeFilter(user, "opportunity");
  const match = { _id: { $in: ids }, isDeleted: false, ...scope } as Record<string, unknown>;
  const me = new Types.ObjectId(user.userId);
  let modified = 0;

  if (input.action === "stage") {
    if (!input.stage) throw new ActionError("Stage is required");
    await guard(user, "opportunity", "edit");
    // Bulk closing bypasses per-record approvals, so it is blocked outright for
    // non-admins whenever the win/loss rule is on — predictable, no partial writes.
    if (input.stage === "won" || input.stage === "lost") {
      const rules = await getApprovalRules();
      if (rules.winLoss.enabled && user.roleKey !== "admin") {
        throw new ActionError(
          "Bulk closing is disabled while win/loss approval is enforced. Close deals individually.",
        );
      }
    }
    const closingBulk = input.stage === "won" || input.stage === "lost";
    const res = await Opportunity.updateMany(match, {
      $set: {
        stage: input.stage,
        stageEnteredAt: new Date(),
        ...(closingBulk ? { closedDate: new Date() } : {}),
        updatedById: me,
      },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "stageChange",
      entityType: "Opportunity",
      entityName: `${modified} opportunities`,
      after: { stage: input.stage },
    });
  } else if (input.action === "owner") {
    if (!input.ownerId) throw new ActionError("Owner is required");
    await guard(user, "opportunity", "assign");
    const res = await Opportunity.updateMany(match, {
      $set: { ownerId: new Types.ObjectId(input.ownerId), updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "assignmentChange",
      entityType: "Opportunity",
      entityName: `${modified} opportunities`,
      after: { ownerId: input.ownerId },
    });
  } else {
    await guard(user, "opportunity", "delete");
    const res = await Opportunity.updateMany(match, {
      $set: { isDeleted: true, updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "delete",
      entityType: "Opportunity",
      entityName: `${modified} opportunities archived`,
    });
  }

  revalidatePath("/opportunities");
  revalidatePath("/opportunities/list");
  return { modified };
});

export const restoreOpportunity = action(deleteOpportunitySchema, async ({ input, user }) => {
  const opp = await Opportunity.findById(input.id);
  if (!opp) throw new NotFoundError();
  await guard(user, "opportunity", "delete", opp);
  opp.isDeleted = false;
  opp.updatedById = new Types.ObjectId(user.userId);
  await opp.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Opportunity",
    entityId: input.id,
    entityName: opp.name,
    after: { restored: true },
  });
  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${input.id}`);
  return { id: input.id };
});
