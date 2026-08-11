"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { BoundFormat } from "@/components/providers/format-provider";
import { DataTableColumnHeader } from "@/components/shared/data-table/column-header";
import { InlineStatusCell } from "@/components/shared/data-table/inline-status-cell";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ACCOUNT_STATUSES } from "@/lib/enums";
import type { ActionResult } from "@/lib/errors";
import { initials } from "@/lib/format";
import type { AccountDTO } from "../types";

type T = (key: string) => string;

export type AccountColumnsOptions = {
  canEditStatus?: boolean;
  onStatusChange?: (id: string, status: string) => Promise<ActionResult<unknown>>;
};

export function accountColumns(
  t: T,
  fmt: BoundFormat,
  opts: AccountColumnsOptions = {},
): ColumnDef<AccountDTO, unknown>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.name")} />,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{row.original.name}</span>
          {row.original.industry && (
            <span className="text-muted-foreground text-xs">{row.original.industry}</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.status")} />,
      cell: ({ row }) =>
        opts.onStatusChange ? (
          <InlineStatusCell
            entity="account"
            value={row.original.status}
            editable={opts.canEditStatus}
            options={ACCOUNT_STATUSES.map((s) => ({ value: s, label: t(`status.account.${s}`) }))}
            onSelect={(status) => opts.onStatusChange!(row.original.id, status)}
          />
        ) : (
          <StatusBadge entity="account" value={row.original.status} />
        ),
    },
    {
      accessorKey: "city",
      header: () => <span className="text-muted-foreground">{t("common.city")}</span>,
      enableSorting: false,
      cell: ({ row }) => <span className="text-sm">{row.original.city ?? "—"}</span>,
    },
    {
      id: "contactsCount",
      header: () => <span className="text-muted-foreground">{t("nav.contacts")}</span>,
      enableSorting: false,
      cell: ({ row }) => <span className="tabular text-sm">{row.original.contactsCount ?? 0}</span>,
    },
    {
      id: "openOpportunitiesCount",
      header: () => <span className="text-muted-foreground">{t("nav.opportunities")}</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <span className="tabular text-sm">{row.original.openOpportunitiesCount ?? 0}</span>
      ),
    },
    {
      accessorKey: "owner",
      header: () => <span className="text-muted-foreground">{t("common.owner")}</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const owner = row.original.owner;
        if (!owner) return <span className="text-muted-foreground/60">—</span>;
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
      accessorKey: "lastActivityAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t("common.lastActivity")} />
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground text-xs">
          {row.original.lastActivityAt ? fmt.relative(row.original.lastActivityAt) : "—"}
        </span>
      ),
    },
  ];
}
