import "server-only";
import { Types } from "mongoose";
import { Notification } from "@/features/notifications/model/notification.model";
import type { NotificationType } from "@/lib/enums";

export async function notify(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  relatedType?: string;
  relatedId?: string;
}): Promise<boolean> {
  if (!input.userId) return false;
  try {
    await Notification.create({
      userId: new Types.ObjectId(input.userId),
      type: input.type,
      title: input.title,
      body: input.body,
      relatedType: input.relatedType,
      relatedId: input.relatedId ? new Types.ObjectId(input.relatedId) : undefined,
    } as Record<string, unknown>);
    return true;
  } catch (err) {
    console.error("[notify] failed to create notification", err);
    return false;
  }
}
