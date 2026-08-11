import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { can, type SessionUser } from "@/lib/rbac";
import type { ModuleKey } from "@/config/rbac.config";
import { checkRecordAccess } from "@/server/record-access";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { AuditLog } from "@/features/audit/model/audit-log.model";
import { User } from "@/features/auth/model/user.model";
import type { HistoryEntityType } from "../constants";

export type HistoryChange = { field: string; before: unknown; after: unknown };

export type RecordHistoryEntry = {
  id: string;
  userId: string;
  userName: string | null;
  action: string;
  createdAt: string;
  changes: HistoryChange[];
};

export type RecordHistoryResult = {
  rows: RecordHistoryEntry[];
  nextBefore: string | null;
  resolvedUsers: Record<string, string>;
};

/** entityType → RBAC module. */
const ENTITY_MODULE = {
  Lead: "lead",
  Contact: "contact",
  Account: "account",
  Opportunity: "opportunity",
  Task: "task",
} as const satisfies Record<HistoryEntityType, ModuleKey>;

const USER_REF_FIELDS = new Set(["ownerId", "assignedToId", "convertedById"]);
const OBJECT_ID_RX = /^[a-f\d]{24}$/i;

/**
 * Re-verify record visibility via the shared record-access helper (403 for a
 * missing module permission, 404 for out-of-scope — never leaks existence).
 */
async function assertRecordVisible(
  user: SessionUser,
  entityType: HistoryEntityType,
  id: Types.ObjectId,
): Promise<void> {
  if (!can(user.permissions, ENTITY_MODULE[entityType], "view")) throw new ForbiddenError();
  const access = await checkRecordAccess(user, entityType, String(id));
  if (access !== "ok") throw new NotFoundError();
}

export async function listRecordHistory(
  user: SessionUser,
  entityType: HistoryEntityType,
  entityId: string,
  opts: { limit?: number; before?: string } = {},
): Promise<RecordHistoryResult> {
  await connectDb();
  if (!Types.ObjectId.isValid(entityId)) throw new NotFoundError();
  const oid = new Types.ObjectId(entityId);

  await assertRecordVisible(user, entityType, oid);

  const limit = Math.min(50, Math.max(1, opts.limit ?? 20));
  const beforeDate = opts.before ? new Date(opts.before) : null;
  const filter: Record<string, unknown> = { entityType, entityId: oid };
  if (beforeDate && !Number.isNaN(beforeDate.getTime())) filter.createdAt = { $lt: beforeDate };

  const docs = await AuditLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit + 1)
    .lean();
  const hasMore = docs.length > limit;
  const page = docs.slice(0, limit);

  const userRefIds = new Set<string>();
  const rows = page.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    const before = (raw.before ?? {}) as Record<string, unknown>;
    const after = (raw.after ?? {}) as Record<string, unknown>;
    const keys = [...Object.keys(after), ...Object.keys(before).filter((k) => !(k in after))];
    const changes: HistoryChange[] = keys.map((field) => {
      const change = { field, before: before[field], after: after[field] };
      if (USER_REF_FIELDS.has(field)) {
        for (const v of [change.before, change.after]) {
          if (typeof v === "string" && OBJECT_ID_RX.test(v)) userRefIds.add(v);
        }
      }
      return change;
    });
    return {
      id: raw.id as string,
      userId: raw.userId as string,
      userName: (raw.userName as string | undefined) ?? null,
      action: raw.action as string,
      createdAt: raw.createdAt as string,
      changes,
    };
  });

  const resolvedUsers: Record<string, string> = {};
  if (userRefIds.size > 0) {
    const users = await User.find({ _id: { $in: [...userRefIds] } })
      .select("name")
      .lean();
    for (const u of users) resolvedUsers[String(u._id)] = u.name;
  }

  return {
    rows,
    nextBefore: hasMore && rows.length > 0 ? rows[rows.length - 1].createdAt : null,
    resolvedUsers,
  };
}
