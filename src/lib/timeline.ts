import "server-only";
import mongoose, { Types } from "mongoose";
import { Activity } from "@/features/activities/model/activity.model";
import type { RelatedType } from "@/lib/model";

export async function writeTimeline(input: {
  type: string;
  relatedType: RelatedType;
  relatedId: string;
  actorId: string;
  subject?: string;
  description?: string;
  isSystem?: boolean;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    await Activity.create({
      type: input.type,
      isSystem: input.isSystem ?? false,
      relatedType: input.relatedType,
      relatedId: new Types.ObjectId(input.relatedId),
      subject: input.subject,
      description: input.description,
      meta: input.meta,
      occurredAt: new Date(),
      ownerId: new Types.ObjectId(input.actorId),
      createdById: new Types.ObjectId(input.actorId),
    } as Record<string, unknown>);

    // Maintain lastActivityAt on the parent record (best-effort).
    const ParentModel = mongoose.models[input.relatedType];
    if (ParentModel) {
      await ParentModel.updateOne(
        { _id: new Types.ObjectId(input.relatedId) },
        { $set: { lastActivityAt: new Date() } },
      );
    }
  } catch (err) {
    console.error("[timeline] failed to write entry", err);
  }
}
