"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { action } from "@/server/action-client";
import { Notification } from "@/features/notifications/model/notification.model";

const markReadSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });

export const markNotificationRead = action(markReadSchema, async ({ input, user }) => {
  await Notification.updateOne(
    { _id: new Types.ObjectId(input.id), userId: new Types.ObjectId(user.userId) },
    { $set: { isRead: true, readAt: new Date() } },
  );
  return { id: input.id };
});

export const markAllNotificationsRead = action(z.object({}).optional(), async ({ user }) => {
  await Notification.updateMany(
    { userId: new Types.ObjectId(user.userId), isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
  );
  return { ok: true };
});
