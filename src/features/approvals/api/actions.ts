"use server";

import mongoose, { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { writeTimeline } from "@/lib/timeline";
import { notify } from "@/lib/notify";
import type { RelatedType } from "@/lib/enums";
import { Approval } from "@/features/approvals/model/approval.model";
// Register the related models so relatedName()'s `mongoose.models[relatedType]`
// lookup resolves even on a process that hasn't yet touched those features.
import "@/features/leads/model/lead.model";
import "@/features/opportunities/model/opportunity.model";
import "@/features/contacts/model/contact.model";
import "@/features/accounts/model/account.model";
import {
  cancelApprovalSchema,
  createApprovalSchema,
  decideApprovalSchema,
} from "@/features/approvals/schema";

async function relatedName(relatedType: string, relatedId: string): Promise<string | undefined> {
  const Model = mongoose.models[relatedType];
  if (!Model) return undefined;
  const doc = await Model.findById(relatedId).select("name").lean<{ name?: string }>();
  return doc?.name;
}

export const createApproval = action(createApprovalSchema, async ({ input, user }) => {
  await guard(user, "approval", "create");
  // Idempotent from any entry point: an open request for the same record is reused
  // without creating/auditing/notifying, so the approver is never spammed. A stale
  // pending request for a LOWER amount is superseded instead — otherwise raising
  // the deal value would leave the approver deciding an outdated figure.
  const existing = await Approval.findOne({
    type: input.type,
    relatedType: input.relatedType,
    relatedId: new Types.ObjectId(input.relatedId),
    status: "submitted",
  })
    .select("_id amount")
    .lean();
  if (existing) {
    const covers = input.amount == null || (existing.amount ?? 0) >= input.amount;
    if (covers) return { id: String(existing._id), reused: true };
    await Approval.updateOne({ _id: existing._id }, { $set: { status: "cancelled" } });
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "update",
      entityType: "Approval",
      entityId: String(existing._id),
      entityName: input.type,
      after: { status: "cancelled", supersededBy: "higher-amount request" },
    });
  }

  const name = await relatedName(input.relatedType, input.relatedId);
  const approval = await Approval.create({
    type: input.type,
    relatedType: input.relatedType,
    relatedId: new Types.ObjectId(input.relatedId),
    relatedName: name,
    requestedById: new Types.ObjectId(user.userId),
    approverId: new Types.ObjectId(input.approverId),
    status: "submitted",
    amount: input.amount,
    requestComment: input.requestComment,
    submittedAt: new Date(),
  });
  const id = String(approval._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Approval",
    entityId: id,
    entityName: input.type,
  });
  await notify({
    userId: input.approverId,
    type: "approvalRequested",
    title: `Approval requested: ${name ?? input.type}`,
    relatedType: "Approval",
    relatedId: id,
  });
  revalidatePath("/approvals");
  return { id, reused: false };
});

export const decideApproval = action(decideApprovalSchema, async ({ input, user }) => {
  const approval = await Approval.findById(input.id);
  if (!approval) throw new NotFoundError();
  await guard(user, "approval", "approve");
  if (String(approval.approverId) !== user.userId && user.roleKey !== "admin") {
    throw new ForbiddenError("Only the assigned approver can decide");
  }
  if (approval.status !== "submitted") throw new ForbiddenError("Already decided");

  approval.status = input.decision;
  approval.approvalComment = input.comment;
  approval.decisionAt = new Date();
  await approval.save();

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "approvalDecision",
    entityType: "Approval",
    entityId: input.id,
    entityName: approval.type,
    after: { status: input.decision },
  });
  await notify({
    userId: String(approval.requestedById),
    type: input.decision === "approved" ? "approvalApproved" : "approvalRejected",
    title: `Approval ${input.decision}: ${approval.relatedName ?? approval.type}`,
    relatedType: "Approval",
    relatedId: input.id,
  });
  if (approval.relatedType && approval.relatedId) {
    await writeTimeline({
      type: "approvalDecision",
      relatedType: approval.relatedType as RelatedType,
      relatedId: String(approval.relatedId),
      actorId: user.userId,
      isSystem: true,
      meta: { type: approval.type, decision: input.decision },
    });
  }
  revalidatePath("/approvals");
  revalidatePath(`/approvals/${input.id}`);
  return { id: input.id };
});

export const cancelApproval = action(cancelApprovalSchema, async ({ input, user }) => {
  const approval = await Approval.findById(input.id);
  if (!approval) throw new NotFoundError();
  if (String(approval.requestedById) !== user.userId && user.roleKey !== "admin") {
    throw new ForbiddenError();
  }
  if (approval.status !== "submitted" && approval.status !== "draft") {
    throw new ForbiddenError("Cannot cancel after a decision");
  }
  approval.status = "cancelled";
  await approval.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Approval",
    entityId: input.id,
    entityName: approval.type,
    after: { status: "cancelled" },
  });
  revalidatePath("/approvals");
  return { id: input.id };
});
