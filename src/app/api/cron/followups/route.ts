import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { env } from "@/config/env";
import { notify } from "@/lib/notify";
import { Notification } from "@/features/notifications/model/notification.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Task } from "@/features/tasks/model/task.model";
import type { NotificationType } from "@/lib/enums";

export const dynamic = "force-dynamic";

/**
 * Daily follow-up sweep. Computed-on-read elsewhere, but a scheduled pass turns
 * due/overdue leads and tasks into actual notifications. Deduped per day so re-runs
 * (or a manual trigger) don't spam the recipient. Token-guarded via CRON_SECRET.
 */

type Notif = {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  relatedType: string;
  relatedId: string;
};

async function notifyOnce(n: Notif, since: Date): Promise<boolean> {
  if (!n.userId) return false;
  const exists = await Notification.exists({
    userId: new Types.ObjectId(n.userId),
    type: n.type,
    relatedId: new Types.ObjectId(n.relatedId),
    createdAt: { $gte: since },
  });
  if (exists) return false;
  return notify(n);
}

export async function GET(req: Request) {
  if (env.CRON_SECRET) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  await connectDb();

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  let sent = 0;

  // --- Tasks (recipient = assignee) ---
  const openTasks = await Task.find({
    isDeleted: { $ne: true },
    status: { $nin: ["completed", "cancelled"] },
    dueDate: { $lt: endOfToday },
  })
    .select("title dueDate assignedToId")
    .lean();

  for (const tdoc of openTasks) {
    const t = tdoc as { _id: unknown; title?: string; dueDate?: Date; assignedToId?: unknown };
    if (!t.assignedToId || !t.dueDate) continue;
    const overdue = new Date(t.dueDate) < startOfToday;
    sent += (await notifyOnce(
      {
        userId: String(t.assignedToId),
        type: overdue ? "followUpOverdue" : "followUpDue",
        title: overdue ? `Task overdue: ${t.title ?? "Untitled"}` : `Task due today: ${t.title ?? "Untitled"}`,
        relatedType: "Task",
        relatedId: String(t._id),
      },
      startOfToday,
    ))
      ? 1
      : 0;
  }

  // --- Leads (recipient = owner) ---
  const openLeads = await Lead.find({
    isDeleted: false,
    status: { $nin: ["converted", "lost", "unqualified"] },
    nextFollowUpAt: { $lt: endOfToday },
  })
    .select("name nextFollowUpAt ownerId")
    .lean();

  for (const ldoc of openLeads) {
    const l = ldoc as { _id: unknown; name?: string; nextFollowUpAt?: Date; ownerId?: unknown };
    if (!l.ownerId || !l.nextFollowUpAt) continue;
    const overdue = new Date(l.nextFollowUpAt) < startOfToday;
    sent += (await notifyOnce(
      {
        userId: String(l.ownerId),
        type: overdue ? "followUpOverdue" : "followUpDue",
        title: overdue ? `Lead follow-up overdue: ${l.name ?? "Lead"}` : `Lead follow-up due today: ${l.name ?? "Lead"}`,
        relatedType: "Lead",
        relatedId: String(l._id),
      },
      startOfToday,
    ))
      ? 1
      : 0;
  }

  return NextResponse.json({
    ok: true,
    scanned: { tasks: openTasks.length, leads: openLeads.length },
    notificationsSent: sent,
  });
}
