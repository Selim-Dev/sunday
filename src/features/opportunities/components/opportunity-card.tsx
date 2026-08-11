"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { getStatusMeta, TONE_DOT } from "@/config/status";
import { formatPercent, initials } from "@/lib/format";
import { useFormat } from "@/components/providers/format-provider";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { OpportunityDTO } from "../types";

export function OpportunityCard({ opp }: { opp: OpportunityDTO }) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const tone = getStatusMeta("opportunity", opp.stage)?.tone ?? "steel";
  const stageLabel = t(`status.opportunity.${opp.stage}`);
  const closed = opp.stage === "won" || opp.stage === "lost";

  // Navigation lives on the title <Link> (a real, keyboard-reachable focus stop).
  // The card root is intentionally non-interactive: the kanban Draggable wrapper
  // owns focus + Space/Enter drag activation, so adding role="button"/tabIndex
  // here would create a nested-button violation and a key conflict with dnd-kit.
  // The root onClick is a pointer-only convenience (no role → no a11y conflict).
  return (
    <div
      onClick={(e) => {
        if (e.target instanceof HTMLElement && e.target.closest("a")) return;
        router.push(`/opportunities/${opp.id}`);
      }}
      className={cn(
        "group bg-surface-raised border-border ring-foreground/5 hover:border-accent/40 hover:shadow-md",
        "relative cursor-grab overflow-hidden rounded-lg border shadow-sm ring-1 transition-all duration-200 ease-out",
        "active:cursor-grabbing",
      )}
    >
      <div className={cn("h-1 w-full", TONE_DOT[tone])} aria-hidden />
      <div className="space-y-2 p-3">
        <div className="space-y-0.5">
          <Link
            href={`/opportunities/${opp.id}`}
            aria-label={`${opp.name} — ${stageLabel}`}
            className="text-foreground focus-visible:ring-ring line-clamp-1 block text-sm font-medium rounded-sm outline-none hover:underline focus-visible:ring-2"
            onClick={(e) => e.stopPropagation()}
          >
            {opp.name}
          </Link>
          {opp.account && (
            <p className="text-muted-foreground line-clamp-1 text-xs">{opp.account.name}</p>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-foreground tabular text-sm font-semibold">
            {fmt.money(opp.estimatedValue)}
          </span>
          {opp.probability != null && (
            <span className="text-muted-foreground tabular text-xs font-medium">
              {formatPercent(opp.probability)}
            </span>
          )}
        </div>
        {opp.nextStep && (
          <p className="text-muted-foreground line-clamp-1 text-xs">
            <span aria-hidden className="me-1 rtl:hidden">
              &rarr;
            </span>
            <span aria-hidden className="me-1 hidden rtl:inline">
              &larr;
            </span>
            {opp.nextStep}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <OverdueDate value={opp.expectedCloseDate} closed={closed} />
          {opp.owner && (
            <Avatar className="size-5">
              <AvatarFallback className="bg-muted text-[9px]">
                {initials(opp.owner.name)}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </div>
    </div>
  );
}
