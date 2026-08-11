"use client";

import Link from "next/link";
import { AlarmClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { useCan } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import type { AgendaItemDTO } from "../types";
import {
  useCompleteAgendaTask,
  useSnoozeFollowUp,
  type MyWorkListKey,
} from "../hooks/use-my-work";
import { AgendaKindIcon } from "./agenda-kind-icon";

const SNOOZE_OPTIONS = [
  { days: 1, labelKey: "myWork.snoozeTomorrow" },
  { days: 3, labelKey: "myWork.snoozeThreeDays" },
  { days: 7, labelKey: "myWork.snoozeNextWeek" },
] as const;

export function AgendaRow({
  item,
  listKey,
  includeDone,
}: {
  item: AgendaItemDTO;
  listKey: MyWorkListKey;
  includeDone: boolean;
}) {
  const t = useT();
  const canEditTask = useCan("task", "edit");
  const canEditLead = useCan("lead", "edit");
  const complete = useCompleteAgendaTask(listKey, includeDone);
  const snooze = useSnoozeFollowUp(listKey);

  return (
    <div className="flex h-12 items-center gap-3 px-4">
      <AgendaKindIcon kind={item.kind} />
      <Link
        href={item.href}
        className={cn(
          "min-w-0 truncate text-sm font-medium hover:underline",
          item.done && "text-muted-foreground line-through",
        )}
      >
        {item.title}
      </Link>
      {item.relatedLabel && (
        <span className="text-muted-foreground hidden max-w-40 truncate text-xs md:inline">
          {item.kind === "followUp" ? item.relatedLabel : humanize(item.relatedLabel)}
        </span>
      )}
      <div className="ms-auto flex shrink-0 items-center gap-3">
        <StatusBadge entity={item.statusEntity} value={item.status} className="hidden sm:inline-flex" />
        {item.priority && <PriorityIndicator value={item.priority} showLabel={false} />}
        <OverdueDate value={item.date} closed={item.done} />
        {item.kind === "task" && canEditTask && (
          <Checkbox
            checked={item.done}
            disabled={item.done || complete.isPending}
            aria-label={t("myWork.markComplete")}
            onCheckedChange={() => complete.mutate({ id: item.id })}
          />
        )}
        {item.kind === "followUp" && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-xs" aria-label={t("myWork.snooze")} />
              }
            >
              <AlarmClock className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canEditLead && (
                <>
                  {SNOOZE_OPTIONS.map((o) => (
                    <DropdownMenuItem
                      key={o.days}
                      disabled={snooze.isPending}
                      onClick={() => snooze.mutate({ id: item.id, days: o.days })}
                    >
                      {t(o.labelKey)}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem render={<Link href={item.href} />}>
                {t("myWork.openLead")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {item.kind === "approval" && (
          <Button size="xs" variant="outline" render={<Link href={item.href} />}>
            {t("myWork.openApproval")}
          </Button>
        )}
      </div>
    </div>
  );
}
