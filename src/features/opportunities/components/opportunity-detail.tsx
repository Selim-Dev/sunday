import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { FavoriteStar } from "@/components/shared/favorite-star";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { AgingIndicator } from "@/components/shared/aging-indicator";
import { Timeline } from "@/components/shared/timeline";
import { ActivityComposer } from "@/components/shared/activity-composer";
import { NotesPanel } from "@/components/shared/notes-panel";
import { AttachmentsPanel } from "@/components/shared/attachments-panel";
import { RelatedTasksPanel } from "@/components/shared/related-tasks-panel";
import { TagPicker } from "@/components/shared/tag-picker";
import {
  RecordDetailLayout,
  SectionCard,
  FieldRow,
} from "@/components/shared/record-detail-layout";
import { Card, CardContent } from "@/components/ui/card";
import { formatPercent } from "@/lib/format";
import { getFormat } from "@/server/format";
import { humanize } from "@/lib/humanize";
import { getDictionary, getLocale } from "@/lib/i18n";
import type { TimelineEntry } from "@/features/activities/api/queries";
import type { NoteDTO } from "@/features/notes/api/queries";
import type { AttachmentDTO } from "@/features/attachments/api/queries";
import type { TaskDTO } from "@/features/tasks/types";
import { GovernanceBanner } from "@/features/approvals/components/governance-banner";
import type { GovernanceStateDTO } from "@/features/approvals/types";
import { RecordHistoryPanel } from "@/features/audit/components/record-history-panel";
import { OpportunityDetailActions } from "./opportunity-detail-actions";
import type { OpportunityDTO } from "../types";

export async function OpportunityDetail({
  opportunity,
  timeline,
  notes,
  attachments,
  tasks,
  governance,
}: {
  opportunity: OpportunityDTO;
  timeline: TimelineEntry[];
  notes: NoteDTO[];
  attachments: AttachmentDTO[];
  tasks: TaskDTO[];
  governance: GovernanceStateDTO | null;
}) {
  const dict = getDictionary(await getLocale());
  const fmt = await getFormat();
  const closed = opportunity.stage === "won" || opportunity.stage === "lost";
  const weighted = opportunity.probability != null
    ? Math.round(opportunity.estimatedValue * (opportunity.probability / 100))
    : null;

  return (
    <RecordDetailLayout
      track={{ type: "Opportunity", id: opportunity.id }}
      title={opportunity.name}
      subtitle={opportunity.account?.name}
      actions={
        <>
          <FavoriteStar entityType="Opportunity" id={opportunity.id} label={opportunity.name} />
          <OpportunityDetailActions opportunity={opportunity} />
        </>
      }
      badges={
        <>
          {opportunity.isDeleted && (
            <span className="bg-muted-foreground/12 text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
              {dict.common.archived}
            </span>
          )}
          <StatusBadge entity="opportunity" value={opportunity.stage} />
          {opportunity.priority && <PriorityIndicator value={opportunity.priority} />}
          <span className="text-foreground tabular text-sm font-semibold">
            {fmt.money(opportunity.estimatedValue)}
          </span>
          {opportunity.probability != null && (
            <span className="text-muted-foreground tabular text-xs font-medium">
              {formatPercent(opportunity.probability)}
            </span>
          )}
        </>
      }
      side={
        <>
          <SectionCard title={dict.tags.tags}>
            <TagPicker module="opportunity" recordId={opportunity.id} tags={opportunity.tags ?? []} />
          </SectionCard>
          <SectionCard title={dict.common.tasks}>
            <RelatedTasksPanel relatedType="Opportunity" relatedId={opportunity.id} tasks={tasks} />
          </SectionCard>
          <SectionCard title={dict.common.timeline}>
            <ActivityComposer relatedType="Opportunity" relatedId={opportunity.id} />
            <Timeline entries={timeline} />
          </SectionCard>
          <RecordHistoryPanel entityType="Opportunity" recordId={opportunity.id} />
          <SectionCard title={dict.common.notes}>
            <NotesPanel relatedType="Opportunity" relatedId={opportunity.id} notes={notes} />
          </SectionCard>
          <SectionCard title={dict.common.attachments}>
            <AttachmentsPanel relatedType="Opportunity" relatedId={opportunity.id} attachments={attachments} />
          </SectionCard>
        </>
      }
    >
      <GovernanceBanner
        state={governance}
        relatedType="Opportunity"
        relatedId={opportunity.id}
        recordName={opportunity.name}
      />

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-5 sm:grid-cols-3">
          <FieldRow
            label={dict.common.account}
            value={
              opportunity.account ? (
                <Link href={`/accounts/${opportunity.account.id}`} className="hover:underline">
                  {opportunity.account.name}
                </Link>
              ) : undefined
            }
          />
          <FieldRow
            label={dict.common.contact}
            value={
              opportunity.relatedContact ? (
                <Link href={`/contacts/${opportunity.relatedContact.id}`} className="hover:underline">
                  {opportunity.relatedContact.name}
                </Link>
              ) : undefined
            }
          />
          <FieldRow
            label={dict.common.value}
            value={<span className="tabular">{fmt.money(opportunity.estimatedValue)}</span>}
          />
          <FieldRow
            label={dict.common.weighted}
            value={
              weighted != null ? <span className="tabular">{fmt.money(weighted)}</span> : undefined
            }
          />
          <FieldRow
            label={dict.common.closeDate}
            value={<OverdueDate value={opportunity.expectedCloseDate} closed={closed} />}
          />
          <FieldRow label={dict.common.source} value={opportunity.source ? humanize(opportunity.source) : undefined} />
          {!closed && <FieldRow label={dict.common.inStage} value={<AgingIndicator since={opportunity.stageEnteredAt} />} />}
          <FieldRow label={dict.common.lastActivity} value={<AgingIndicator since={opportunity.lastActivityAt} idleLabel="ago" />} />
          <FieldRow label={dict.common.nextStep} value={opportunity.nextStep} />
          {opportunity.stage === "lost" && <FieldRow label={dict.common.lostReason} value={opportunity.lostReason} />}
        </CardContent>
      </Card>

      {opportunity.description && (
        <Card>
          <CardContent className="space-y-2 pt-5">
            <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
              {dict.common.description}
            </span>
            <p className="text-sm whitespace-pre-wrap">{opportunity.description}</p>
          </CardContent>
        </Card>
      )}
    </RecordDetailLayout>
  );
}
