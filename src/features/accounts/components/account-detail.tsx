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
import { getFormat } from "@/server/format";
import { humanize } from "@/lib/humanize";
import { getDictionary, getLocale } from "@/lib/i18n";
import type { TimelineEntry } from "@/features/activities/api/queries";
import type { NoteDTO } from "@/features/notes/api/queries";
import type { AttachmentDTO } from "@/features/attachments/api/queries";
import type { TaskDTO } from "@/features/tasks/types";
import { RecordHistoryPanel } from "@/features/audit/components/record-history-panel";
import type { AccountRelations } from "../api/relations";
import { AccountDetailActions } from "./account-detail-actions";
import type { AccountDTO } from "../types";

function LinkRow({ href, primary, secondary }: { href: string; primary: string; secondary?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="hover:bg-hover -mx-2 flex items-center justify-between gap-2 rounded-md px-2 py-1.5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span className="truncate text-sm">{primary}</span>
      {secondary && <span className="flex shrink-0 items-center gap-2">{secondary}</span>}
    </Link>
  );
}

export async function AccountDetail({
  account,
  relations,
  timeline,
  notes,
  attachments,
  tasks,
}: {
  account: AccountDTO;
  relations: AccountRelations;
  timeline: TimelineEntry[];
  notes: NoteDTO[];
  attachments: AttachmentDTO[];
  tasks: TaskDTO[];
}) {
  const dict = getDictionary(await getLocale());
  const fmt = await getFormat();

  return (
    <RecordDetailLayout
      track={{ type: "Account", id: account.id }}
      title={account.name}
      subtitle={account.industry}
      actions={
        <>
          <FavoriteStar entityType="Account" id={account.id} label={account.name} />
          <AccountDetailActions account={account} />
        </>
      }
      badges={
        <>
          {account.isDeleted && (
            <span className="bg-muted-foreground/12 text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
              {dict.common.archived}
            </span>
          )}
          <StatusBadge entity="account" value={account.status} />
        </>
      }
      side={
        <>
          <SectionCard title={dict.tags.tags}>
            <TagPicker module="account" recordId={account.id} tags={account.tags ?? []} />
          </SectionCard>
          <SectionCard title={dict.common.tasks}>
            <RelatedTasksPanel relatedType="Account" relatedId={account.id} tasks={tasks} />
          </SectionCard>
          <SectionCard title={dict.common.timeline}>
            <ActivityComposer relatedType="Account" relatedId={account.id} />
            <Timeline entries={timeline} />
          </SectionCard>
          <RecordHistoryPanel entityType="Account" recordId={account.id} />
          <SectionCard title={dict.common.notes}>
            <NotesPanel relatedType="Account" relatedId={account.id} notes={notes} />
          </SectionCard>
          <SectionCard title={dict.common.attachments}>
            <AttachmentsPanel relatedType="Account" relatedId={account.id} attachments={attachments} />
          </SectionCard>
        </>
      }
    >
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-5 sm:grid-cols-3">
          <FieldRow label={dict.common.city} value={account.city} />
          <FieldRow label={dict.common.country} value={account.country} />
          <FieldRow label={dict.common.website} value={account.website} />
          <FieldRow label={dict.common.mainPhone} value={account.mainPhone} />
          <FieldRow label={dict.common.mainEmail} value={account.mainEmail} />
          <FieldRow label={dict.common.priority} value={account.priority ? humanize(account.priority) : undefined} />
        </CardContent>
      </Card>

      {/* The note typed on the account form. Distinct from the collaborative
          NotesPanel in the side column, which holds threaded team notes. */}
      {account.notes && (
        <Card>
          <CardContent className="space-y-2 pt-5">
            <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
              {dict.common.notes}
            </span>
            <p className="text-sm whitespace-pre-wrap">{account.notes}</p>
          </CardContent>
        </Card>
      )}

      <SectionCard title={dict.nav.contacts}>
        {relations.contacts.length ? (
          relations.contacts.map((c) => (
            <LinkRow
              key={c.id}
              href={`/contacts/${c.id}`}
              primary={c.name}
              secondary={
                c.contactType ? (
                  <span className="text-muted-foreground text-xs">{humanize(c.contactType)}</span>
                ) : undefined
              }
            />
          ))
        ) : (
          <p className="text-muted-foreground py-2 text-sm">{dict.common.noResults}</p>
        )}
      </SectionCard>

      <SectionCard title={dict.nav.opportunities}>
        {relations.opportunities.length ? (
          relations.opportunities.map((o) => (
            <LinkRow
              key={o.id}
              href={`/opportunities/${o.id}`}
              primary={o.name}
              secondary={
                <>
                  <StatusBadge entity="opportunity" value={o.stage} />
                  <span className="tabular text-xs">{fmt.money(o.estimatedValue)}</span>
                </>
              }
            />
          ))
        ) : (
          <p className="text-muted-foreground py-2 text-sm">{dict.common.noResults}</p>
        )}
      </SectionCard>

      {relations.leads.length > 0 && (
        <SectionCard title={dict.nav.leads}>
          {relations.leads.map((l) => (
            <LinkRow
              key={l.id}
              href={`/leads/${l.id}`}
              primary={l.name}
              secondary={<StatusBadge entity="lead" value={l.status} />}
            />
          ))}
        </SectionCard>
      )}
    </RecordDetailLayout>
  );
}
