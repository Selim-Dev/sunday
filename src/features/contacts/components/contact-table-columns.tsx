"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTableColumnHeader } from "@/components/shared/data-table/column-header";
import { InlineStatusCell } from "@/components/shared/data-table/inline-status-cell";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CONTACT_STATUSES } from "@/lib/enums";
import type { ActionResult } from "@/lib/errors";
import { initials } from "@/lib/format";
import { humanize } from "@/lib/humanize";
import type { ContactDTO } from "../types";

type T = (key: string) => string;

export type ContactColumnsOptions = {
  canEditStatus?: boolean;
  onStatusChange?: (id: string, status: string) => Promise<ActionResult<unknown>>;
};

export function contactColumns(
  t: T,
  opts: ContactColumnsOptions = {},
): ColumnDef<ContactDTO, unknown>[] {
  return [
    {
      accessorKey: "firstName",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.name")} />,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{row.original.fullName}</span>
          {row.original.jobTitle && (
            <span className="text-muted-foreground text-xs">{row.original.jobTitle}</span>
          )}
        </div>
      ),
    },
    {
      id: "account",
      header: () => <span className="text-muted-foreground">{t("common.accountCompany")}</span>,
      enableSorting: false,
      cell: ({ row }) =>
        row.original.account ? (
          <Link
            href={`/accounts/${row.original.account.id}`}
            onClick={(e) => e.stopPropagation()}
            data-no-row-click
            className="text-sm hover:underline"
          >
            {row.original.account.name}
          </Link>
        ) : row.original.companyName ? (
          // Typed by hand — a company with no Account record, so nothing to link to.
          <span className="text-sm">{row.original.companyName}</span>
        ) : (
          <span className="text-muted-foreground/60">—</span>
        ),
    },
    {
      accessorKey: "contactType",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.details")} />,
      cell: ({ row }) =>
        row.original.contactType ? (
          <Badge variant="outline" className="font-normal">
            {humanize(row.original.contactType)}
          </Badge>
        ) : (
          <span className="text-muted-foreground/60">—</span>
        ),
    },
    {
      accessorKey: "email",
      header: () => <span className="text-muted-foreground">{t("auth.email")}</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">{row.original.email ?? row.original.mobile ?? "—"}</span>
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
      accessorKey: "status",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.status")} />,
      cell: ({ row }) =>
        opts.onStatusChange ? (
          <InlineStatusCell
            entity="contact"
            value={row.original.status}
            editable={opts.canEditStatus}
            options={CONTACT_STATUSES.map((s) => ({ value: s, label: t(`status.contact.${s}`) }))}
            onSelect={(status) => opts.onStatusChange!(row.original.id, status)}
          />
        ) : (
          <StatusBadge entity="contact" value={row.original.status} />
        ),
    },
  ];
}
