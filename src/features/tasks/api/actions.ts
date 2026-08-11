"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard, teamMemberIds } from "@/server/guard";
import { ActionError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import type { PermissionAction } from "@/config/rbac.config";
import { auditSnapshot, diffFields, writeAudit } from "@/lib/audit";
import { serializeDoc } from "@/lib/serialize";
import { writeTimeline } from "@/lib/timeline";
import { notify } from "@/lib/notify";
import { RELATED_TYPES, type RelatedType } from "@/lib/model";
import { Task } from "@/features/tasks/model/task.model";
import {
  bulkTaskSchema,
  changeTaskStatusSchema,
  completeTaskSchema,
  createTaskSchema,
  deleteTaskSchema,
  updateTaskSchema,
} from "@/features/tasks/schema";

/**
 * Task authorization deviates from `guard()`: tasks are scoped by `assignedToId`
 * (the assignee does the work), not `ownerId`. Permit the assignee OR the
 * creator within the caller's task scope so an assignee can act on their own task.
 */
async function guardTask(
  user: SessionUser,
  action: PermissionAction,
  task: { assignedToId?: unknown; ownerId?: unknown },
): Promise<void> {
  if (!can(user.permissions, "task", action)) throw new ForbiddenError();
  const scope = scopeFor(user.permissions, "task") ?? "own";
  if (scope === "all") return;
  const assignee = String(task.assignedToId ?? "");
  const owner = String(task.ownerId ?? "");
  if (scope === "own") {
    if (assignee === user.userId || owner === user.userId) return;
    throw new ForbiddenError();
  }
  const ids = (await teamMemberIds(user)).map(String);
  if (ids.includes(assignee) || ids.includes(owner)) return;
  throw new ForbiddenError();
}

function oid(id?: string) {
  return id ? new Types.ObjectId(id) : undefined;
}

// Business-relevant fields diffed into the update audit entry.
const TASK_WATCHED_FIELDS = [
  "title",
  "assignedToId",
  "dueDate",
  "status",
  "priority",
  "description",
] as const;

export const createTask = action(createTaskSchema, async ({ input, user }) => {
  await guard(user, "task", "create");
  const owner = new Types.ObjectId(user.userId);
  const assignee = new Types.ObjectId(input.assignedToId);
  const task = await Task.create({
    title: input.title,
    assignedToId: assignee,
    dueDate: new Date(input.dueDate),
    status: input.status,
    priority: input.priority,
    description: input.description,
    relatedType: input.relatedType,
    relatedId: oid(input.relatedId),
    ownerId: owner,
    createdById: owner,
    updatedById: owner,
  });
  const id = String(task._id);
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "create",
    entityType: "Task",
    entityId: id,
    entityName: task.title,
  });
  if (input.relatedType && input.relatedId && (RELATED_TYPES as readonly string[]).includes(input.relatedType)) {
    await writeTimeline({
      type: "followUp",
      relatedType: input.relatedType as RelatedType,
      relatedId: input.relatedId,
      actorId: user.userId,
      subject: task.title,
    });
  }
  if (input.assignedToId !== user.userId) {
    await notify({
      userId: input.assignedToId,
      type: "taskAssigned",
      title: `Task assigned: ${task.title}`,
      relatedType: "Task",
      relatedId: id,
    });
  }
  revalidatePath("/tasks");
  return { id };
});

export const updateTask = action(updateTaskSchema, async ({ input, user }) => {
  const task = await Task.findById(input.id);
  if (!task || task.isDeleted) throw new NotFoundError();
  await guardTask(user, "edit", task);
  const beforeSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(task.toObject()),
    TASK_WATCHED_FIELDS,
  );
  const patch = { ...input.patch } as Record<string, unknown>;
  if ("assignedToId" in patch && input.patch.assignedToId) patch.assignedToId = new Types.ObjectId(input.patch.assignedToId);
  if ("dueDate" in patch && input.patch.dueDate) patch.dueDate = new Date(input.patch.dueDate);
  if ("relatedId" in patch) patch.relatedId = oid(input.patch.relatedId);
  Object.assign(task, patch, { updatedById: new Types.ObjectId(user.userId) });
  await task.save();
  const afterSnap = auditSnapshot(
    serializeDoc<Record<string, unknown>>(task.toObject()),
    TASK_WATCHED_FIELDS,
  );
  const diff = diffFields(beforeSnap, afterSnap, [...TASK_WATCHED_FIELDS]);
  const changed = Object.keys(diff.after).length > 0;
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Task",
    entityId: input.id,
    entityName: task.title,
    ...(changed ? { before: diff.before, after: diff.after } : {}),
  });
  revalidatePath("/tasks");
  return { id: input.id };
});

export const changeTaskStatus = action(changeTaskStatusSchema, async ({ input, user }) => {
  const task = await Task.findById(input.id);
  if (!task || task.isDeleted) throw new NotFoundError();
  await guardTask(user, "edit", task);
  const from = task.status;
  task.status = input.status;
  if (input.status === "completed") task.completedAt = new Date();
  task.updatedById = new Types.ObjectId(user.userId);
  await task.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "statusChange",
    entityType: "Task",
    entityId: input.id,
    entityName: task.title,
    before: { status: from },
    after: { status: input.status },
  });
  revalidatePath("/tasks");
  return { id: input.id };
});

export const completeTask = action(completeTaskSchema, async ({ input, user }) => {
  const task = await Task.findById(input.id);
  if (!task || task.isDeleted) throw new NotFoundError();
  await guardTask(user, "edit", task);
  const from = task.status;
  task.status = "completed";
  task.completedAt = new Date();
  task.updatedById = new Types.ObjectId(user.userId);
  await task.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "statusChange",
    entityType: "Task",
    entityId: input.id,
    entityName: task.title,
    before: { status: from },
    after: { status: "completed" },
  });
  if (task.relatedType && task.relatedId && (RELATED_TYPES as readonly string[]).includes(task.relatedType)) {
    await writeTimeline({
      type: "followUp",
      relatedType: task.relatedType as RelatedType,
      relatedId: String(task.relatedId),
      actorId: user.userId,
      isSystem: true,
      subject: `Completed: ${task.title}`,
    });
  }
  revalidatePath("/tasks");
  return { id: input.id };
});

export const deleteTask = action(deleteTaskSchema, async ({ input, user }) => {
  const task = await Task.findById(input.id);
  if (!task || task.isDeleted) throw new NotFoundError();
  await guardTask(user, "delete", task);
  task.isDeleted = true;
  task.updatedById = new Types.ObjectId(user.userId);
  await task.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "delete",
    entityType: "Task",
    entityId: input.id,
    entityName: task.title,
  });
  revalidatePath("/tasks");
  return { id: input.id };
});

export const restoreTask = action(deleteTaskSchema, async ({ input, user }) => {
  const task = await Task.findById(input.id);
  if (!task) throw new NotFoundError();
  await guardTask(user, "delete", task);
  task.isDeleted = false;
  task.updatedById = new Types.ObjectId(user.userId);
  await task.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Task",
    entityId: input.id,
    entityName: task.title,
    after: { restored: true },
  });
  revalidatePath("/tasks");
  return { id: input.id };
});

/** Tasks are scoped by `assignedToId` (the list view buckets by assignee), not ownerId. */
async function taskScopeMatch(user: Parameters<typeof teamMemberIds>[0]): Promise<Record<string, unknown>> {
  const scope = scopeFor(user.permissions, "task") ?? "own";
  if (scope === "all") return {};
  if (scope === "team") return { assignedToId: { $in: await teamMemberIds(user) } };
  return { assignedToId: new Types.ObjectId(user.userId) };
}

export const bulkUpdateTasks = action(bulkTaskSchema, async ({ input, user }) => {
  const ids = input.ids.map((id) => new Types.ObjectId(id));
  const scope = await taskScopeMatch(user);
  const match = { _id: { $in: ids }, isDeleted: { $ne: true }, ...scope } as Record<string, unknown>;
  const me = new Types.ObjectId(user.userId);
  let modified = 0;

  if (input.action === "status") {
    if (!input.status) throw new ActionError("Status is required");
    await guard(user, "task", "edit");
    const completing = input.status === "completed";
    const res = await Task.updateMany(match, {
      $set: {
        status: input.status,
        updatedById: me,
        ...(completing ? { completedAt: new Date() } : {}),
      },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "update",
      entityType: "Task",
      entityName: `${modified} tasks`,
      after: { status: input.status },
    });
  } else if (input.action === "owner") {
    if (!input.ownerId) throw new ActionError("Assignee is required");
    await guard(user, "task", "edit");
    const res = await Task.updateMany(match, {
      $set: { assignedToId: new Types.ObjectId(input.ownerId), updatedById: me },
    });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "assignmentChange",
      entityType: "Task",
      entityName: `${modified} tasks`,
      after: { assignedToId: input.ownerId },
    });
    if (modified > 0 && input.ownerId !== user.userId) {
      await notify({
        userId: input.ownerId,
        type: "taskAssigned",
        title: `${modified} tasks assigned to you`,
      });
    }
  } else {
    await guard(user, "task", "delete");
    const res = await Task.updateMany(match, { $set: { isDeleted: true, updatedById: me } });
    modified = res.modifiedCount;
    await writeAudit({
      userId: user.userId,
      userName: user.name,
      action: "delete",
      entityType: "Task",
      entityName: `${modified} tasks archived`,
    });
  }

  revalidatePath("/tasks");
  return { modified };
});
