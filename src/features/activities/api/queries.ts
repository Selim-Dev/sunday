import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { Activity } from "@/features/activities/model/activity.model";
import "@/features/auth/model/user.model";
import type { RelatedType } from "@/lib/model";

export type TimelineEntry = {
  id: string;
  type: string;
  isSystem: boolean;
  subject?: string;
  description?: string;
  occurredAt: string;
  meta?: Record<string, unknown>;
  actor: { id: string; name: string } | null;
};

export async function getTimeline(
  relatedType: RelatedType,
  relatedId: string,
  limit = 50,
): Promise<TimelineEntry[]> {
  await connectDb();
  if (!Types.ObjectId.isValid(relatedId)) return [];
  const docs = await Activity.find({
    relatedType,
    relatedId: new Types.ObjectId(relatedId),
  })
    .sort({ occurredAt: -1 })
    .limit(limit)
    .populate("ownerId", "name")
    .lean();

  return docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    const owner = raw.ownerId as { id: string; name: string } | null;
    return {
      id: raw.id as string,
      type: raw.type as string,
      isSystem: Boolean(raw.isSystem),
      subject: raw.subject as string | undefined,
      description: raw.description as string | undefined,
      occurredAt: raw.occurredAt as string,
      meta: raw.meta as Record<string, unknown> | undefined,
      actor: owner ?? null,
    };
  });
}
