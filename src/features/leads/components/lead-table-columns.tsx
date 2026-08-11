"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTableColumnHeader } from "@/components/shared/data-table/column-header";
import { InlineStatusCell } from "@/components/shared/data-table/inline-status-cell";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LEAD_STATUSES } from "@/lib/enums";
import type { ActionResult } from "@/lib/errors";
import { initials } from "@/lib/format";
import type { BoundFormat } from "@/components/providers/format-provider";
import { LeadScoreBadge, scoreBandLabel } from "./lead-score-badge";
import type { LeadDTO } from "../types";

type T = (key: string) => string;

export type LeadColumnsOptions = {
  canEditStatus?: boolean;
  onStatusChange?: (id: string, status: string) => Promise<ActionResult<unknown>>;
};

export function leadColumns(
  t: T,
  fmt: BoundFormat,
  opts: LeadColumnsOptions = {},
): ColumnDef<LeadDTO, unknown>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("nav.leads")} />,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium tracking-tight">{row.original.name}</span>
          {row.original.companyName && (
            <span className="text-muted-foreground text-xs">{row.original.companyName}</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "contactPerson",
      header: () => <span className="text-muted-foreground">{t("common.contact")}</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">{row.original.contactPerson}</span>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.status")} />,
      cell: ({ row }) =>
        opts.onStatusChange ? (
          <InlineStatusCell
            entity="lead"
            value={row.original.status}
            editable={opts.canEditStatus}
            options={LEAD_STATUSES.map((s) => ({ value: s, label: t(`status.lead.${s}`) }))}
            onSelect={(status) => opts.onStatusChange!(row.original.id, status)}
          />
        ) : (
          <StatusBadge entity="lead" value={row.original.status} />
        ),
    },
    {
      accessorKey: "priority",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.priority")} />,
      cell: ({ row }) => <PriorityIndicator value={row.original.priority} />,
    },
    {
      accessorKey: "score",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("leads.score")} />,
      cell: ({ row }) =>
        row.original.scoreBand ? (
          <LeadScoreBadge
            band={row.original.scoreBand}
            score={row.original.score}
            label={scoreBandLabel(t, row.original.scoreBand)}
          />
        ) : null,
    },
    {
      accessorKey: "owner",
      header: () => <span className="text-muted-foreground">{t("common.owner")}</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const owner = row.original.owner;
        if (!owner)
          return (
            <span className="text-muted-foreground/60" aria-label={t("common.none")}>
              —
            </span>
          );
        return (
          <div className="flex items-center gap-2">
            <Avatar className="size-6 shrink-0">
              <AvatarFallback className="bg-surface-sunken text-[10px]" aria-label={owner.name}>
                {initials(owner.name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-foreground text-sm">{owner.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "estimatedValue",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.value")} />,
      cell: ({ row }) => (
        <span className="tabular text-foreground text-sm">
          {fmt.money(row.original.estimatedValue)}
        </span>
      ),
    },
    {
      accessorKey: "nextFollowUpAt",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.followUp")} />,
      cell: ({ row }) => <OverdueDate value={row.original.nextFollowUpAt} />,
    },
    {
      accessorKey: "updatedAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t("common.updatedAt")} />
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground text-xs">
          {fmt.relative(row.original.updatedAt)}
        </span>
      ),
    },
  ];
}
