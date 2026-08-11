"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { recordHref } from "@/lib/routes";
import { DataTableColumnHeader } from "@/components/shared/data-table/column-header";
import { InlineStatusCell } from "@/components/shared/data-table/inline-status-cell";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { OverdueDate } from "@/components/shared/overdue-indicator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TASK_STATUSES } from "@/lib/enums";
import type { ActionResult } from "@/lib/errors";
import { initials } from "@/lib/format";
import type { TaskDTO } from "../types";

type T = (key: string) => string;

export type TaskColumnsOptions = {
  canEditStatus?: boolean;
  onStatusChange?: (id: string, status: string) => Promise<ActionResult<unknown>>;
  /** Archived bucket: the leading cell restores instead of completing. */
  archived?: boolean;
  onRestore?: (id: string) => void;
};

export function taskColumns(
  t: T,
  onComplete: (id: string) => void,
  opts: TaskColumnsOptions = {},
): ColumnDef<TaskDTO, unknown>[] {
  return [
    {
      id: "done",
      header: () => null,
      enableSorting: false,
      cell: ({ row }) => {
        if (opts.archived) {
          return opts.onRestore ? (
            <button
              type="button"
              data-no-row-click
              onClick={(e) => {
                e.stopPropagation();
                opts.onRestore!(row.original.id);
              }}
              aria-label={t("common.restore")}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-5 cursor-pointer items-center justify-center rounded transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none"
            >
              <RotateCcw className="size-4" />
            </button>
          ) : null;
        }
        const done = row.original.status === "completed";
        return (
          <button
            type="button"
            data-no-row-click
            onClick={(e) => {
              e.stopPropagation();
              if (!done) onComplete(row.original.id);
            }}
            disabled={done}
            aria-pressed={done}
            aria-label={done ? t("status.task.completed") : t("actions.completed")}
            className={cn(
              "ring-offset-background focus-visible:ring-ring flex size-4 items-center justify-center rounded border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
              done
                ? "bg-success border-success text-success-foreground"
                : "border-line-strong hover:border-success hover:bg-success/10 cursor-pointer",
            )}
          >
            {done && <Check className="size-3" />}
          </button>
        );
      },
    },
    {
      accessorKey: "title",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.name")} />,
      cell: ({ row }) => (
        <span
          className={cn(
            "text-sm font-medium",
            (row.original.status === "completed" || opts.archived) &&
              "text-muted-foreground line-through",
          )}
        >
          {row.original.title}
        </span>
      ),
    },
    {
      id: "related",
      header: () => <span className="text-muted-foreground">{t("common.related")}</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const href =
          row.original.relatedType && row.original.relatedId
            ? recordHref(row.original.relatedType, row.original.relatedId)
            : null;
        return href ? (
          <Link
            href={href}
            data-no-row-click
            onClick={(e) => e.stopPropagation()}
            className="text-muted-foreground text-xs hover:underline"
          >
            {row.original.relatedType}
          </Link>
        ) : (
          <span className="text-muted-foreground/60">—</span>
        );
      },
    },
    {
      accessorKey: "assignedTo",
      header: () => <span className="text-muted-foreground">{t("common.assignee")}</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const a = row.original.assignedTo;
        if (!a) return <span className="text-muted-foreground/60">—</span>;
        return (
          <div className="flex items-center gap-2">
            <Avatar className="size-6">
              <AvatarFallback className="bg-muted text-[10px]">{initials(a.name)}</AvatarFallback>
            </Avatar>
            <span className="text-sm">{a.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "dueDate",
      header: ({ column }) => <DataTableColumnHeader column={column} title={t("common.due")} />,
      cell: ({ row }) => (
        <OverdueDate value={row.original.dueDate} closed={row.original.status === "completed"} />
      ),
    },
    {
      accessorKey: "priority",
      header: () => <span className="text-muted-foreground">{t("common.priority")}</span>,
      enableSorting: false,
      cell: ({ row }) => <PriorityIndicator value={row.original.priority} />,
    },
    {
      accessorKey: "status",
      header: () => <span className="text-muted-foreground">{t("common.status")}</span>,
      enableSorting: false,
      cell: ({ row }) =>
        opts.onStatusChange ? (
          <InlineStatusCell
            entity="task"
            value={row.original.status}
            editable={opts.canEditStatus}
            options={TASK_STATUSES.map((s) => ({ value: s, label: t(`status.task.${s}`) }))}
            onSelect={(status) => opts.onStatusChange!(row.original.id, status)}
          />
        ) : (
          <StatusBadge entity="task" value={row.original.status} />
        ),
    },
  ];
}
