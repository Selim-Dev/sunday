import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getTaskById } from "@/features/tasks/api/queries";
import { getTimeline } from "@/features/activities/api/queries";
import { listNotes } from "@/features/notes/api/queries";
import { listAttachments } from "@/features/attachments/api/queries";
import { TaskDetail } from "@/features/tasks/components/task-detail";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const task = await getTaskById(user, id);
  if (!task) notFound();

  const [timeline, notes, attachments] = await Promise.all([
    getTimeline("Task", id),
    listNotes("Task", id, user.userId),
    listAttachments("Task", id),
  ]);

  return <TaskDetail task={task} timeline={timeline} notes={notes} attachments={attachments} />;
}
