import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getAccountById } from "@/features/accounts/api/queries";
import { getAccountRelations } from "@/features/accounts/api/relations";
import { getTimeline } from "@/features/activities/api/queries";
import { listNotes } from "@/features/notes/api/queries";
import { listAttachments } from "@/features/attachments/api/queries";
import { listTasksForRecord } from "@/features/tasks/api/queries";
import { AccountDetail } from "@/features/accounts/components/account-detail";

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const account = await getAccountById(user, id);
  if (!account) notFound();

  const [relations, timeline, notes, attachments, tasks] = await Promise.all([
    getAccountRelations(id),
    getTimeline("Account", id),
    listNotes("Account", id, user.userId),
    listAttachments("Account", id),
    listTasksForRecord("Account", id),
  ]);

  return (
    <AccountDetail
      account={account}
      relations={relations}
      timeline={timeline}
      notes={notes}
      attachments={attachments}
      tasks={tasks}
    />
  );
}
