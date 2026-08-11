"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { getStatusMeta, TONE_DOT } from "@/config/status";
import { initials } from "@/lib/format";
import { useFormat } from "@/components/providers/format-provider";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useT } from "@/lib/i18n/provider";
import { LeadScoreBadge, scoreBandLabel } from "./lead-score-badge";
import type { LeadDTO } from "../types";

export function LeadCard({ lead }: { lead: LeadDTO }) {
  const router = useRouter();
  const t = useT();
  const fmt = useFormat();
  const tone = getStatusMeta("lead", lead.status)?.tone ?? "steel";

  function open() {
    router.push(`/leads/${lead.id}`);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      className={cn(
        "group focus-visible:ring-ring focus-visible:ring-offset-background cursor-pointer overflow-hidden rounded-lg border border-line-strong bg-surface-raised shadow-sm outline-none transition-[box-shadow,border-color,transform] duration-200 ease-[--ease-spring]",
        "hover:border-accent/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5",
      )}
    >
      <div className={cn("h-1 w-full", TONE_DOT[tone])} aria-hidden="true" />
      <div className="space-y-2.5 p-3">
        <div className="space-y-0.5">
          <p className="text-foreground line-clamp-1 text-sm font-semibold tracking-tight">
            {lead.name}
          </p>
          <p className="text-muted-foreground line-clamp-1 text-xs">{lead.companyName}</p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {lead.priority && <PriorityIndicator value={lead.priority} showLabel={false} />}
            {lead.scoreBand && (
              <LeadScoreBadge
                band={lead.scoreBand}
                score={lead.score}
                label={scoreBandLabel(t, lead.scoreBand)}
              />
            )}
          </div>
          <span className="tabular text-foreground text-xs font-medium">
            {fmt.money(lead.estimatedValue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <OverdueDate value={lead.nextFollowUpAt} />
          {lead.owner && (
            <Avatar className="size-5 shrink-0" title={lead.owner.name}>
              <AvatarFallback className="bg-surface-sunken text-[9px]" aria-label={lead.owner.name}>
                {initials(lead.owner.name)}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </div>
    </div>
  );
}
