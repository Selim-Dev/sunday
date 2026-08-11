import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import type { SessionUser } from "@/lib/rbac";
import { Notification } from "@/features/notifications/model/notification.model";

export type NotificationDTO = {
  id: string;
  type: string;
  title: string;
  body?: string;
  relatedType?: string;
  relatedId?: string;
  isRead: boolean;
  createdAt: string;
};

export type NotificationListResult = { rows: NotificationDTO[]; total: number; unread: number };

export async function listNotifications(
  user: SessionUser,
  opts: { page?: number; pageSize?: number; type?: string },
): Promise<NotificationListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(opts.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(opts.pageSize ?? 30) || 30));
  const userId = new Types.ObjectId(user.userId);
  const filter: Record<string, unknown> = { userId, ...(opts.type ? { type: opts.type } : {}) };

  // `unread` stays unfiltered — it feeds the global badge regardless of the type filter.
  const [docs, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    rows: docs.map((d) => {
      const raw = serializeDoc<Record<string, unknown>>(d);
      return {
        id: raw.id as string,
        type: raw.type as string,
        title: raw.title as string,
        body: raw.body as string | undefined,
        relatedType: raw.relatedType as string | undefined,
        relatedId: raw.relatedId as string | undefined,
        isRead: Boolean(raw.isRead),
        createdAt: raw.createdAt as string,
      };
    }),
    total,
    unread,
  };
}

export async function unreadCount(user: SessionUser): Promise<number> {
  await connectDb();
  return Notification.countDocuments({ userId: new Types.ObjectId(user.userId), isRead: false });
}
