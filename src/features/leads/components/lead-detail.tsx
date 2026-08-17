import { StatusBadge } from "@/components/shared/status-badge";
import { FavoriteStar } from "@/components/shared/favorite-star";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { OverdueDate } from "@/components/shared/overdue-indicator";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/format";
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
import { LeadDetailActions } from "./lead-detail-actions";
import { LeadScoreBadge } from "./lead-score-badge";
import type { LeadDTO } from "../types";

export async function LeadDetail({
  lead,
  timeline,
  notes,
  attachments,
  tasks,
  governance,
}: {
  lead: LeadDTO;
  timeline: TimelineEntry[];
  notes: NoteDTO[];
  attachments: AttachmentDTO[];
  tasks: TaskDTO[];
  governance: GovernanceStateDTO | null;
}) {
  const dict = getDictionary(await getLocale());
  const fmt = await getFormat();

  return (
    <RecordDetailLayout
      track={{ type: "Lead", id: lead.id }}
      title={lead.name}
      subtitle={lead.companyName}
      actions={
        <>
          <FavoriteStar entityType="Lead" id={lead.id} label={lead.name} />
          <LeadDetailActions lead={lead} />
        </>
      }
      badges={
        <>
          {lead.isDeleted && (
            <span className="bg-surface-sunken text-muted-foreground border-line-strong rounded-md border px-2 py-0.5 text-xs font-medium">
              {dict.common.archived}
            </span>
          )}
          <StatusBadge entity="lead" value={lead.status} />
          {lead.scoreBand && (
            <LeadScoreBadge
              band={lead.scoreBand}
              score={lead.score}
              label={
                lead.scoreBand === "hot"
                  ? dict.leads.bandHot
                  : lead.scoreBand === "warm"
                    ? dict.leads.bandWarm
                    : dict.leads.bandCold
              }
            />
          )}
          {lead.priority && <PriorityIndicator value={lead.priority} />}
          {lead.owner && (
            <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
              <Avatar className="size-5">
                <AvatarFallback className="bg-surface-sunken text-[9px]" aria-label={lead.owner.name}>
                  {initials(lead.owner.name)}
                </AvatarFallback>
              </Avatar>
              {lead.owner.name}
            </span>
          )}
          <span className="tabular text-foreground text-sm font-medium">
            {fmt.money(lead.estimatedValue)}
          </span>
        </>
      }
      side={
        <>
          <SectionCard title={dict.tags.tags}>
            <TagPicker module="lead" recordId={lead.id} tags={lead.tags ?? []} />
          </SectionCard>
          <SectionCard title={dict.common.tasks}>
            <RelatedTasksPanel relatedType="Lead" relatedId={lead.id} tasks={tasks} />
          </SectionCard>
          <SectionCard title={dict.common.timeline}>
            <ActivityComposer relatedType="Lead" relatedId={lead.id} />
            <Timeline entries={timeline} />
          </SectionCard>
          <RecordHistoryPanel entityType="Lead" recordId={lead.id} />
          <SectionCard title={dict.common.notes}>
            <NotesPanel relatedType="Lead" relatedId={lead.id} notes={notes} />
          </SectionCard>
          <SectionCard title={dict.common.attachments}>
            <AttachmentsPanel relatedType="Lead" relatedId={lead.id} attachments={attachments} />
          </SectionCard>
        </>
      }
    >
      <GovernanceBanner
        state={governance}
        relatedType="Lead"
        relatedId={lead.id}
        recordName={lead.name}
      />

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-5 sm:grid-cols-3">
          <FieldRow label={dict.common.contact} value={lead.contactPerson} />
          <FieldRow label={dict.auth.email} value={lead.email} />
          <FieldRow label={dict.common.mobile} value={lead.mobile} />
          <FieldRow
            label={dict.common.source}
            value={
              lead.source === "other" && lead.sourceOther
                ? `${humanize(lead.source)} — ${lead.sourceOther}`
                : humanize(lead.source)
            }
          />
          {lead.status === "assigned" && lead.assignedBy && (
            <FieldRow label={dict.leads.assignedBy} value={lead.assignedBy.name} />
          )}
          <FieldRow label={dict.common.industry} value={lead.industry} />
          <FieldRow label={dict.common.city} value={lead.city} />
          <FieldRow label={dict.common.value} value={fmt.money(lead.estimatedValue)} />
          <FieldRow
            label={dict.common.followUp}
            value={<OverdueDate value={lead.nextFollowUpAt} />}
          />
        </CardContent>
      </Card>

      {lead.qualificationNotes && (
        <Card>
          <CardContent className="space-y-2 pt-5">
            <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
              {dict.leads.description}
            </span>
            <p className="text-sm whitespace-pre-wrap">{lead.qualificationNotes}</p>
          </CardContent>
        </Card>
      )}
    </RecordDetailLayout>
  );
}
