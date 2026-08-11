import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { scopeFor, type SessionUser } from "@/lib/rbac";
import { teamMemberIds } from "@/server/guard";
import { Activity } from "@/features/activities/model/activity.model";
import "@/features/auth/model/user.model";

export type ActivityRow = {
  id: string;
  type: string;
  isSystem: boolean;
  actor: { id: string; name: string } | null;
  relatedType: string;
  relatedId: string;
  subject?: string;
  description?: string;
  occurredAt: string;
};

export type ActivityListResult = { rows: ActivityRow[]; total: number };

export async function listActivities(
  user: SessionUser,
  opts: { page?: number; pageSize?: number; type?: string },
): Promise<ActivityListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(opts.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(opts.pageSize ?? 40) || 40));

  const scope = scopeFor(user.permissions, "activity") ?? "own";
  const filter: Record<string, unknown> = {};
  if (scope === "own") filter.ownerId = new Types.ObjectId(user.userId);
  else if (scope === "team") filter.ownerId = { $in: await teamMemberIds(user) };
  if (opts.type) filter.type = opts.type;

  const [docs, total] = await Promise.all([
    Activity.find(filter)
      .sort({ occurredAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate("ownerId", "name")
      .lean(),
    Activity.countDocuments(filter),
  ]);

  const rows = docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    const actor = raw.ownerId as { id: string; name: string } | null;
    return {
      id: raw.id as string,
      type: raw.type as string,
      isSystem: Boolean(raw.isSystem),
      actor: actor ?? null,
      relatedType: raw.relatedType as string,
      relatedId: raw.relatedId as string,
      subject: raw.subject as string | undefined,
      description: raw.description as string | undefined,
      occurredAt: raw.occurredAt as string,
    };
  });

  return { rows, total };
}
