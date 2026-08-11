import Link from "next/link";
import { recordHref } from "@/lib/routes";
import { StatusBadge } from "@/components/shared/status-badge";
import { FavoriteStar } from "@/components/shared/favorite-star";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { Timeline } from "@/components/shared/timeline";
import { NotesPanel } from "@/components/shared/notes-panel";
import { AttachmentsPanel } from "@/components/shared/attachments-panel";
import { RecordDetailLayout, SectionCard, FieldRow } from "@/components/shared/record-detail-layout";
import { Card, CardContent } from "@/components/ui/card";
import { getDictionary, getLocale } from "@/lib/i18n";
import type { TimelineEntry } from "@/features/activities/api/queries";
import type { NoteDTO } from "@/features/notes/api/queries";
import type { AttachmentDTO } from "@/features/attachments/api/queries";
import { RecordHistoryPanel } from "@/features/audit/components/record-history-panel";
import { TaskDetailActions } from "./task-detail-actions";
import type { TaskDTO } from "../types";

export async function TaskDetail({
  task,
  timeline,
  notes,
  attachments,
}: {
  task: TaskDTO;
  timeline: TimelineEntry[];
  notes: NoteDTO[];
  attachments: AttachmentDTO[];
}) {
  const dict = getDictionary(await getLocale());

  return (
    <RecordDetailLayout
      track={{ type: "Task", id: task.id }}
      title={task.title}
      subtitle={task.assignedTo?.name}
      actions={
        <>
          <FavoriteStar entityType="Task" id={task.id} label={task.title} />
          <TaskDetailActions task={task} />
        </>
      }
      badges={
        <>
          <StatusBadge entity="task" value={task.status} />
          {task.priority && <PriorityIndicator value={task.priority} />}
          <OverdueDate value={task.dueDate} closed={task.status === "completed"} />
        </>
      }
      side={
        <>
          <SectionCard title={dict.common.timeline}>
            <Timeline entries={timeline} />
          </SectionCard>
          <RecordHistoryPanel entityType="Task" recordId={task.id} />
          <SectionCard title={dict.common.notes}>
            <NotesPanel relatedType="Task" relatedId={task.id} notes={notes} />
          </SectionCard>
          <SectionCard title={dict.common.attachments}>
            <AttachmentsPanel relatedType="Task" relatedId={task.id} attachments={attachments} />
          </SectionCard>
        </>
      }
    >
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-5 sm:grid-cols-3">
          <FieldRow label={dict.common.assignee} value={task.assignedTo?.name} />
          <FieldRow label={dict.common.due} value={<OverdueDate value={task.dueDate} closed={task.status === "completed"} />} />
          <FieldRow
            label={dict.common.related}
            value={
              task.relatedType && task.relatedId ? (
                <Link href={recordHref(task.relatedType, task.relatedId) ?? "#"} className="hover:underline">
                  {task.relatedType}
                </Link>
              ) : undefined
            }
          />
        </CardContent>
      </Card>

      {task.description && (
        <Card>
          <CardContent className="space-y-2 pt-5">
            <span className="text-muted-foreground text-[11px] tracking-wide uppercase">{dict.common.description}</span>
            <p className="text-sm whitespace-pre-wrap">{task.description}</p>
          </CardContent>
        </Card>
      )}
    </RecordDetailLayout>
  );
}
