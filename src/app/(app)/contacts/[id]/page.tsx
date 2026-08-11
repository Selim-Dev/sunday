import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getContactById } from "@/features/contacts/api/queries";
import { getContactRelations } from "@/features/contacts/api/relations";
import { getTimeline } from "@/features/activities/api/queries";
import { listNotes } from "@/features/notes/api/queries";
import { listAttachments } from "@/features/attachments/api/queries";
import { listTasksForRecord } from "@/features/tasks/api/queries";
import { ContactDetail } from "@/features/contacts/components/contact-detail";

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const contact = await getContactById(user, id);
  if (!contact) notFound();

  const [relations, timeline, notes, attachments, tasks] = await Promise.all([
    getContactRelations(id),
    getTimeline("Contact", id),
    listNotes("Contact", id, user.userId),
    listAttachments("Contact", id),
    listTasksForRecord("Contact", id),
  ]);

  return (
    <ContactDetail
      contact={contact}
      relations={relations}
      timeline={timeline}
      notes={notes}
      attachments={attachments}
      tasks={tasks}
    />
  );
}
