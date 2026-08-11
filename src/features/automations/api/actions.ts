"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { AutomationRule } from "@/features/automations/model/automation-rule.model";
import {
  createAutomationSchema,
  deleteAutomationSchema,
  toggleAutomationSchema,
  updateAutomationSchema,
} from "@/features/automations/schema";

export const createAutomation = action(createAutomationSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const rule = await AutomationRule.create({
    name: input.name,
    module: input.module,
    event: input.event,
    conditions: input.conditions,
    actions: input.actions,
    isActive: true,
    createdById: new Types.ObjectId(user.userId),
  });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "AutomationRule",
    entityId: String(rule._id),
    entityName: rule.name,
  });
  revalidatePath("/admin/automations");
  return { id: String(rule._id) };
});

export const updateAutomation = action(updateAutomationSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const rule = await AutomationRule.findById(input.id);
  if (!rule) throw new NotFoundError();
  const raw = rule.toObject();
  // Full small objects in the audit entry — diffFields is shallow and would
  // misreport the conditions/actions arrays. isActive stays toggle-owned.
  const before = {
    name: raw.name,
    module: raw.module,
    event: raw.event,
    conditions: serializeDoc<Record<string, unknown>[]>(raw.conditions ?? []),
    actions: serializeDoc<Record<string, unknown>[]>(raw.actions ?? []),
  };
  rule.name = input.name;
  rule.module = input.module;
  rule.event = input.event;
  rule.set("conditions", input.conditions);
  rule.set("actions", input.actions);
  await rule.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "AutomationRule",
    entityId: input.id,
    entityName: rule.name,
    before,
    after: {
      name: input.name,
      module: input.module,
      event: input.event,
      conditions: input.conditions,
      actions: input.actions,
    },
  });
  revalidatePath("/admin/automations");
  return { id: input.id };
});

export const toggleAutomation = action(toggleAutomationSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const rule = await AutomationRule.findById(input.id);
  if (!rule) throw new NotFoundError();
  rule.isActive = input.isActive;
  await rule.save();
  revalidatePath("/admin/automations");
  return { id: input.id };
});

export const deleteAutomation = action(deleteAutomationSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const res = await AutomationRule.deleteOne({ _id: new Types.ObjectId(input.id) });
  if (res.deletedCount === 0) throw new NotFoundError();
  revalidatePath("/admin/automations");
  return { id: input.id };
});
