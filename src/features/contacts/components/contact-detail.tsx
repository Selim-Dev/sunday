import Link from "next/link";
import { StatusBadge } from "@/components/shared/status-badge";
import { FavoriteStar } from "@/components/shared/favorite-star";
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
import { Badge } from "@/components/ui/badge";
import { getFormat } from "@/server/format";
import { humanize } from "@/lib/humanize";
import { getDictionary, getLocale } from "@/lib/i18n";
import type { TimelineEntry } from "@/features/activities/api/queries";
import type { NoteDTO } from "@/features/notes/api/queries";
import type { AttachmentDTO } from "@/features/attachments/api/queries";
import type { TaskDTO } from "@/features/tasks/types";
import { RecordHistoryPanel } from "@/features/audit/components/record-history-panel";
import type { ContactRelations } from "../api/relations";
import { ContactDetailActions } from "./contact-detail-actions";
import type { ContactDTO } from "../types";

export async function ContactDetail({
  contact,
  relations,
  timeline,
  notes,
  attachments,
  tasks,
}: {
  contact: ContactDTO;
  relations: ContactRelations;
  timeline: TimelineEntry[];
  notes: NoteDTO[];
  attachments: AttachmentDTO[];
  tasks: TaskDTO[];
}) {
  const dict = getDictionary(await getLocale());
  const fmt = await getFormat();

  return (
    <RecordDetailLayout
      track={{ type: "Contact", id: contact.id }}
      title={contact.fullName}
      subtitle={contact.jobTitle}
      actions={
        <>
          <FavoriteStar
            entityType="Contact"
            id={contact.id}
            label={`${contact.firstName} ${contact.lastName}`}
          />
          <ContactDetailActions contact={contact} />
        </>
      }
      badges={
        <>
          {contact.isDeleted && (
            <span className="bg-muted-foreground/12 text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
              {dict.common.archived}
            </span>
          )}
          <StatusBadge entity="contact" value={contact.status} />
          {contact.contactType && (
            <Badge variant="outline" className="font-normal">
              {humanize(contact.contactType)}
            </Badge>
          )}
          {contact.account ? (
            <Link
              href={`/accounts/${contact.account.id}`}
              className="text-muted-foreground hover:text-foreground rounded-sm text-xs underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {contact.account.name}
            </Link>
          ) : (
            // No Account record — show the hand-typed company, unlinked.
            contact.companyName && (
              <span className="text-muted-foreground text-xs">{contact.companyName}</span>
            )
          )}
        </>
      }
      side={
        <>
          <SectionCard title={dict.tags.tags}>
            <TagPicker module="contact" recordId={contact.id} tags={contact.tags ?? []} />
          </SectionCard>
          <SectionCard title={dict.common.tasks}>
            <RelatedTasksPanel relatedType="Contact" relatedId={contact.id} tasks={tasks} />
          </SectionCard>
          <SectionCard title={dict.common.timeline}>
            <ActivityComposer relatedType="Contact" relatedId={contact.id} />
            <Timeline entries={timeline} />
          </SectionCard>
          <RecordHistoryPanel entityType="Contact" recordId={contact.id} />
          <SectionCard title={dict.common.notes}>
            <NotesPanel relatedType="Contact" relatedId={contact.id} notes={notes} />
          </SectionCard>
          <SectionCard title={dict.common.attachments}>
            <AttachmentsPanel relatedType="Contact" relatedId={contact.id} attachments={attachments} />
          </SectionCard>
        </>
      }
    >
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-5 sm:grid-cols-3">
          <FieldRow label={dict.auth.email} value={contact.email} />
          <FieldRow label={dict.common.mobile} value={contact.mobile} />
          <FieldRow label={dict.common.officePhone} value={contact.officePhone} />
          <FieldRow label={dict.common.department} value={contact.department} />
          <FieldRow label={dict.common.city} value={contact.city} />
          <FieldRow label={dict.common.country} value={contact.country} />
        </CardContent>
      </Card>

      {/* The note typed on the contact form. Distinct from the collaborative
          NotesPanel in the side column, which holds threaded team notes. */}
      {contact.notes && (
        <Card>
          <CardContent className="space-y-2 pt-5">
            <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
              {dict.common.notes}
            </span>
            <p className="text-sm whitespace-pre-wrap">{contact.notes}</p>
          </CardContent>
        </Card>
      )}

      <SectionCard title={dict.contacts.relationshipIntelligence}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <FieldRow label={dict.common.decisionRole} value={contact.decisionRole} />
          <FieldRow label={dict.common.influence} value={contact.influenceLevel ? humanize(contact.influenceLevel) : undefined} />
          <FieldRow
            label={dict.common.relationship}
            value={contact.relationshipStrength ? humanize(contact.relationshipStrength) : undefined}
          />
          <FieldRow
            label={dict.common.preferred}
            value={contact.preferredContactMethod ? humanize(contact.preferredContactMethod) : undefined}
          />
        </div>
      </SectionCard>

      <SectionCard title={dict.nav.opportunities}>
        {relations.opportunities.length ? (
          relations.opportunities.map((o) => (
            <Link
              key={o.id}
              href={`/opportunities/${o.id}`}
              className="hover:bg-hover -mx-2 flex items-center justify-between gap-2 rounded-md px-2 py-1.5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="truncate text-sm">{o.name}</span>
              <span className="flex shrink-0 items-center gap-2">
                <StatusBadge entity="opportunity" value={o.stage} />
                <span className="tabular text-xs">{fmt.money(o.estimatedValue)}</span>
              </span>
            </Link>
          ))
        ) : (
          <p className="text-muted-foreground py-2 text-sm">{dict.common.noResults}</p>
        )}
      </SectionCard>
    </RecordDetailLayout>
  );
}
