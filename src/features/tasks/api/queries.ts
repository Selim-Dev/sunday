import "server-only";
import { Types } from "mongoose";
import { startOfDay, endOfDay } from "date-fns";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { scopeFor, type SessionUser } from "@/lib/rbac";
import { canWriteRecord, teamMemberIds } from "@/server/guard";
import { Task } from "@/features/tasks/model/task.model";
import "@/features/auth/model/user.model";
import type { TaskBucket, TaskDTO, TaskListResult } from "@/features/tasks/types";

type RawTask = Record<string, unknown> & {
  assignedToId?: { id: string; name: string } | string | null;
};

function toDTO(raw: RawTask): TaskDTO {
  const assignee =
    raw.assignedToId && typeof raw.assignedToId === "object"
      ? (raw.assignedToId as { id: string; name: string })
      : null;
  const dto = raw as unknown as TaskDTO;
  return {
    ...dto,
    assignedTo: assignee,
    assignedToId: assignee?.id ?? (typeof raw.assignedToId === "string" ? raw.assignedToId : ""),
  };
}

/**
 * Task scope deviation: visibility keys on `assignedToId` (the assignee), but a
 * task's creator/owner (`ownerId`) must also be able to see a task they own even
 * when it is assigned to someone else — mirroring guardTask's edit permission.
 * `sharedWithIds` adds the read-only grants an @mention hands out.
 *
 * Wrapped in `$and` so a caller's own top-level `$or` can't collide with (and
 * silently erase) the scope.
 */
export async function taskVisibleFilter(user: SessionUser): Promise<Record<string, unknown>> {
  const scope = scopeFor(user.permissions, "task") ?? "own";
  if (scope === "all") return {};
  const uid = new Types.ObjectId(user.userId);
  const or: Record<string, unknown>[] = [{ sharedWithIds: uid }];
  if (scope === "team") {
    const ids = await teamMemberIds(user);
    or.push({ assignedToId: { $in: ids } }, { ownerId: { $in: ids } });
  } else {
    or.push({ assignedToId: uid }, { ownerId: uid });
  }
  return { $and: [{ $or: or }] };
}

export async function listTasks(
  user: SessionUser,
  opts: { bucket?: TaskBucket; page?: number; pageSize?: number; q?: string; sort?: string },
): Promise<TaskListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(opts.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(opts.pageSize ?? 40) || 40));

  const bucket = opts.bucket ?? "mine";
  const scope = scopeFor(user.permissions, "task") ?? "own";
  // The archived bucket lists soft-deleted tasks (scoped) so they can be restored.
  const filter: Record<string, unknown> = {
    isDeleted: bucket === "archived",
    ...(await taskVisibleFilter(user)),
  };

  if (bucket === "mine") filter.assignedToId = new Types.ObjectId(user.userId);
  // The team bucket only widens for users whose task scope actually spans a team;
  // an own-scoped user requesting bucket=team stays bound by taskVisibleFilter.
  else if (bucket === "team" && scope !== "own")
    filter.assignedToId = { $in: await teamMemberIds(user) };
  else if (bucket === "completed") filter.status = "completed";
  else if (bucket === "dueToday") {
    filter.dueDate = { $gte: startOfDay(new Date()), $lte: endOfDay(new Date()) };
    filter.status = { $nin: ["completed", "cancelled"] };
  } else if (bucket === "overdue") {
    filter.dueDate = { $lt: startOfDay(new Date()) };
    filter.status = { $nin: ["completed", "cancelled"] };
  }

  if (opts.q) filter.title = new RegExp(opts.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const sortField = opts.sort?.replace(/^-/, "") ?? "dueDate";
  const sortDir = opts.sort?.startsWith("-") ? -1 : 1;

  const [docs, total] = await Promise.all([
    Task.find(filter)
      .sort({ [sortField]: sortDir as 1 | -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate("assignedToId", "name")
      .lean(),
    Task.countDocuments(filter),
  ]);

  return { rows: docs.map((d) => toDTO(serializeDoc<RawTask>(d))), total };
}

export async function getTaskById(user: SessionUser, id: string): Promise<TaskDTO | null> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) return null;
  const filter: Record<string, unknown> = { _id: new Types.ObjectId(id), isDeleted: false, ...(await taskVisibleFilter(user)) };
  const doc = await Task.findOne(filter).populate("assignedToId", "name").lean();
  if (!doc) return null;
  return { ...toDTO(serializeDoc<RawTask>(doc)), readOnly: !(await canWriteRecord(user, "task", doc)) };
}

export async function listTasksForRecord(relatedType: string, relatedId: string): Promise<TaskDTO[]> {
  await connectDb();
  if (!Types.ObjectId.isValid(relatedId)) return [];
  const filter: Record<string, unknown> = {
    relatedType,
    relatedId: new Types.ObjectId(relatedId),
    isDeleted: false,
  };
  const docs = await Task.find(filter).sort({ dueDate: 1 }).populate("assignedToId", "name").lean();
  return docs.map((d) => toDTO(serializeDoc<RawTask>(d)));
}
