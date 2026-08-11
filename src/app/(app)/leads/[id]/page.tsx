import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getGovernanceState } from "@/server/approval-gate";
import { getLeadById } from "@/features/leads/api/queries";
import { getTimeline } from "@/features/activities/api/queries";
import { listNotes } from "@/features/notes/api/queries";
import { listAttachments } from "@/features/attachments/api/queries";
import { listTasksForRecord } from "@/features/tasks/api/queries";
import { LeadDetail } from "@/features/leads/components/lead-detail";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const lead = await getLeadById(user, id);
  if (!lead) notFound();

  const [timeline, notes, attachments, tasks, governance] = await Promise.all([
    getTimeline("Lead", id),
    listNotes("Lead", id, user.userId),
    listAttachments("Lead", id),
    listTasksForRecord("Lead", id),
    lead.isDeleted || lead.status === "converted" || lead.status === "lost"
      ? Promise.resolve(null)
      : getGovernanceState(user, {
          kind: "leadConversion",
          recordId: id,
          ownerId: lead.ownerId,
        }),
  ]);

  return (
    <LeadDetail
      lead={lead}
      timeline={timeline}
      notes={notes}
      attachments={attachments}
      tasks={tasks}
      governance={governance}
    />
  );
}
