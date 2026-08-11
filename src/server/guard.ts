import "server-only";
import { cache } from "react";
import { Types } from "mongoose";
import { ForbiddenError } from "@/lib/errors";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import type { ModuleKey, PermissionAction } from "@/config/rbac.config";
import { User } from "@/features/auth/model/user.model";

type OwnedRecord = { ownerId?: unknown } | null | undefined;

/**
 * Users whose records a manager (team scope) may access: self + direct reports + same team.
 * Request-memoized: dashboard/report queries resolve several module scopes per request
 * (getSessionUser is cache()d, so `user` is reference-stable within a request).
 */
export const teamMemberIds = cache(async (user: SessionUser): Promise<Types.ObjectId[]> => {
  const self = new Types.ObjectId(user.userId);
  const or: Record<string, unknown>[] = [{ _id: self }, { managerId: self }];
  if (user.teamId) or.push({ teamId: new Types.ObjectId(user.teamId) });
  const docs = await User.find({ $or: or }).select("_id").lean();
  const ids = docs.map((d) => d._id as Types.ObjectId);
  return ids.length ? ids : [self];
});

/** Produce the Mongo scope filter for a list query based on the user's scope for a module. */
export async function scopeFilter(
  user: SessionUser,
  module: ModuleKey,
): Promise<Record<string, unknown>> {
  const scope = scopeFor(user.permissions, module) ?? "own";
  if (scope === "all") return {};
  if (scope === "team") return { ownerId: { $in: await teamMemberIds(user) } };
  return { ownerId: new Types.ObjectId(user.userId) };
}

/** The canonical list query: soft-delete filter + access scope + caller's extra filters. */
export async function baseQuery(
  user: SessionUser,
  module: ModuleKey,
  extra: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  return { isDeleted: false, ...(await scopeFilter(user, module)), ...extra };
}

/** Assert the user may perform `action` on `module` (and, if given, on this owned record). */
export async function guard(
  user: SessionUser,
  module: ModuleKey,
  action: PermissionAction,
  record?: OwnedRecord,
): Promise<void> {
  if (!can(user.permissions, module, action)) throw new ForbiddenError();
  if (!record) return;

  const scope = scopeFor(user.permissions, module) ?? "own";
  if (scope === "all") return;

  const ownerId = record.ownerId ? String(record.ownerId) : "";
  if (scope === "own") {
    if (ownerId === user.userId) return;
    throw new ForbiddenError();
  }
  if (scope === "team") {
    const ids = (await teamMemberIds(user)).map(String);
    if (ids.includes(ownerId)) return;
    throw new ForbiddenError();
  }
  throw new ForbiddenError();
}
