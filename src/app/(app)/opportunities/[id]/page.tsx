import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getGovernanceState } from "@/server/approval-gate";
import { getOpportunityById } from "@/features/opportunities/api/queries";
import { getTimeline } from "@/features/activities/api/queries";
import { listNotes } from "@/features/notes/api/queries";
import { listAttachments } from "@/features/attachments/api/queries";
import { listTasksForRecord } from "@/features/tasks/api/queries";
import { OpportunityDetail } from "@/features/opportunities/components/opportunity-detail";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const opportunity = await getOpportunityById(user, id);
  if (!opportunity) notFound();

  const [timeline, notes, attachments, tasks, governance] = await Promise.all([
    getTimeline("Opportunity", id),
    listNotes("Opportunity", id, user.userId),
    listAttachments("Opportunity", id),
    listTasksForRecord("Opportunity", id),
    opportunity.isDeleted || opportunity.stage === "won" || opportunity.stage === "lost"
      ? Promise.resolve(null)
      : getGovernanceState(user, {
          kind: "winLoss",
          recordId: id,
          estimatedValue: opportunity.estimatedValue,
          ownerId: opportunity.ownerId,
        }),
  ]);

  return (
    <OpportunityDetail
      opportunity={opportunity}
      timeline={timeline}
      notes={notes}
      attachments={attachments}
      tasks={tasks}
      governance={governance}
    />
  );
}
