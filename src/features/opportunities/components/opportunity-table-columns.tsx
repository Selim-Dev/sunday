"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTableColumnHeader } from "@/components/shared/data-table/column-header";
import { InlineStatusCell } from "@/components/shared/data-table/inline-status-cell";
import { StatusBadge } from "@/components/shared/status-badge";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { OPPORTUNITY_STAGES } from "@/lib/enums";
import type { ActionResult } from "@/lib/errors";
import { formatPercent, initials } from "@/lib/format";
import type { BoundFormat } from "@/components/providers/format-provider";
import type { OpportunityDTO } from "../types";

type T = (key: string) => string;

export type OpportunityColumnsOptions = {
  canEditStage?: boolean;
  onStageChange?: (id: string, stage: string) => Promise<ActionResult<unknown>>;
};

export function opportunityColumns(
  t: T,
  fmt: BoundFormat,
  opts: OpportunityColumnsOptions = {},
): ColumnDef<OpportunityDTO, unknown>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.name")} />,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{row.original.name}</span>
          {row.original.account && (
            <span className="text-muted-foreground text-xs">{row.original.account.name}</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "stage",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.stage")} />,
      cell: ({ row }) =>
        opts.onStageChange ? (
          <InlineStatusCell
            entity="opportunity"
            value={row.original.stage}
            editable={opts.canEditStage}
            options={OPPORTUNITY_STAGES.map((s) => ({
              value: s,
              label: t(`status.opportunity.${s}`),
            }))}
            onSelect={(stage) => opts.onStageChange!(row.original.id, stage)}
          />
        ) : (
          <StatusBadge entity="opportunity" value={row.original.stage} />
        ),
    },
    {
      accessorKey: "estimatedValue",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.value")} />,
      cell: ({ row }) => (
        <span className="text-foreground tabular text-sm font-medium">
          {fmt.money(row.original.estimatedValue)}
        </span>
      ),
    },
    {
      accessorKey: "probability",
      header: ({ column }) => <DataTableColumnHeader column={column} title="%" />,
      cell: ({ row }) =>
        row.original.probability != null ? (
          <span className="text-muted-foreground tabular text-sm">
            {formatPercent(row.original.probability)}
          </span>
        ) : (
          <span className="text-muted-foreground/60" aria-label={t("common.none")}>
            —
          </span>
        ),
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
            <Avatar className="size-6">
              <AvatarFallback className="bg-muted text-[10px]">{initials(owner.name)}</AvatarFallback>
            </Avatar>
            <span className="text-sm">{owner.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "expectedCloseDate",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.closeDate")} />,
      cell: ({ row }) => (
        <OverdueDate
          value={row.original.expectedCloseDate}
          closed={row.original.stage === "won" || row.original.stage === "lost"}
        />
      ),
    },
  ];
}
