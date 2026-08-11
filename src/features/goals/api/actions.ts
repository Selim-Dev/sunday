"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { diffFields, writeAudit } from "@/lib/audit";
import { Goal } from "@/features/goals/model/goal.model";
import { User } from "@/features/auth/model/user.model";
import { resolvePeriod } from "@/features/goals/period";
import {
  createGoalSchema,
  deleteGoalSchema,
  updateGoalSchema,
} from "@/features/goals/schema";

const AUDIT_FIELDS = [
  "scope",
  "refId",
  "metric",
  "periodType",
  "periodStart",
  "periodEnd",
  "target",
] as const;

type GoalSnapshot = {
  scope: string;
  refId: unknown;
  metric: string;
  periodType: string;
  periodStart: Date;
  periodEnd: Date;
  target: number;
};

function snapshot(goal: GoalSnapshot): Record<string, unknown> {
  return {
    scope: goal.scope,
    refId: String(goal.refId),
    metric: goal.metric,
    periodType: goal.periodType,
    periodStart: goal.periodStart,
    periodEnd: goal.periodEnd,
    target: goal.target,
  };
}

async function assertActiveUser(refId: string): Promise<void> {
  const exists = await User.exists({ _id: new Types.ObjectId(refId), isActive: true });
  if (!exists) {
    throw new ActionError("Selected user was not found", {
      fieldErrors: { refId: ["Select an active user"] },
    });
  }
}

export const createGoal = action(createGoalSchema, async ({ input, user }) => {
  // refId plays the ownership role for goals — scope enforcement reuses guard() verbatim.
  await guard(user, "goal", "create", { ownerId: input.refId });
  await assertActiveUser(input.refId);

  const { periodStart, periodEnd } = resolvePeriod(
    input.periodType,
    new Date(`${input.periodStart}T00:00:00`),
  );
  const goal = await Goal.create({
    scope: input.scope,
    refId: new Types.ObjectId(input.refId),
    metric: input.metric,
    periodType: input.periodType,
    periodStart,
    periodEnd,
    target: input.target,
    createdById: new Types.ObjectId(user.userId),
  });
  const id = String(goal._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Goal",
    entityId: id,
    entityName: `${goal.metric} · ${goal.periodType}`,
    after: snapshot(goal),
  });
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { id };
});

export const updateGoal = action(updateGoalSchema, async ({ input, user }) => {
  const goal = await Goal.findById(input.id);
  if (!goal) throw new NotFoundError();
  await guard(user, "goal", "edit", { ownerId: goal.refId });
  if (input.patch.refId) {
    await guard(user, "goal", "edit", { ownerId: input.patch.refId });
    await assertActiveUser(input.patch.refId);
  }
  const before = snapshot(goal);

  if (input.patch.scope) goal.scope = input.patch.scope;
  if (input.patch.refId) goal.refId = new Types.ObjectId(input.patch.refId);
  if (input.patch.metric) goal.metric = input.patch.metric;
  if (input.patch.target !== undefined) goal.target = input.patch.target;
  if (input.patch.periodType || input.patch.periodStart) {
    const anchor = input.patch.periodStart
      ? new Date(`${input.patch.periodStart}T00:00:00`)
      : goal.periodStart;
    const nextType = input.patch.periodType ?? goal.periodType;
    const { periodStart, periodEnd } = resolvePeriod(nextType, anchor);
    goal.periodType = nextType;
    goal.periodStart = periodStart;
    goal.periodEnd = periodEnd;
  }
  await goal.save();

  const diff = diffFields(before, snapshot(goal), [...AUDIT_FIELDS]);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Goal",
    entityId: input.id,
    entityName: `${goal.metric} · ${goal.periodType}`,
    before: diff.before,
    after: diff.after,
  });
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { id: input.id };
});

export const deleteGoal = action(deleteGoalSchema, async ({ input, user }) => {
  const goal = await Goal.findById(input.id);
  if (!goal) throw new NotFoundError();
  await guard(user, "goal", "delete", { ownerId: goal.refId });
  // Hard delete — goals are config docs (AutomationRule precedent), not business records.
  await Goal.deleteOne({ _id: goal._id });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Goal",
    entityId: input.id,
    entityName: `${goal.metric} · ${goal.periodType}`,
    before: snapshot(goal),
  });
  revalidatePath("/goals");
  revalidatePath("/dashboard");
  return { id: input.id };
});
