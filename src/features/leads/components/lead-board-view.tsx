"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, List, Columns3 } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Can } from "@/components/shared/can";
import { Button } from "@/components/ui/button";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { KanbanBoard, type KanbanColumnDef } from "@/components/shared/kanban/kanban-board";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { getStatusMeta } from "@/config/status";
import { LEAD_KANBAN_STATUSES, LEAD_SOURCES, PRIORITIES } from "@/lib/enums";
import { humanize } from "@/lib/humanize";
import { useFormat } from "@/components/providers/format-provider";
import { gateFromError, type ApprovalGatePayload } from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import { LeadCard } from "./lead-card";
import { useLeadBoard } from "../hooks/use-leads";
import { useChangeLeadStatus } from "../hooks/use-lead-mutations";

function ViewToggle() {
  const t = useT();
  const search = useSearchParams().toString();
  const qs = search ? `?${search}` : "";
  return (
    <div className="border-line-strong bg-surface-raised inline-flex items-center rounded-md border p-0.5 shadow-sm">
      <Button
        variant="ghost"
        size="icon-sm"
        render={<Link href={`/leads${qs}`} />}
        aria-label={t("common.table")}
      >
        <List className="size-4" />
      </Button>
      <Button
        variant="secondary"
        size="icon-sm"
        render={<Link href={`/leads/board${qs}`} />}
        aria-label={t("common.board")}
        aria-current="page"
      >
        <Columns3 className="size-4" />
      </Button>
    </div>
  );
}

export function LeadBoardView() {
  const t = useT();
  const fmt = useFormat();
  const params = useTableParams();
  const { data, isLoading } = useLeadBoard(params.filters);
  const changeStatus = useChangeLeadStatus(params.filters);
  const [gate, setGate] = useState<{ payload: ApprovalGatePayload; name: string } | null>(null);

  const columns: KanbanColumnDef[] = LEAD_KANBAN_STATUSES.map((s) => ({
    id: s,
    title: t(`status.lead.${s}`),
    tone: getStatusMeta("lead", s)?.tone,
  }));

  const filterDefs: FilterDef[] = [
    {
      key: "priority",
      label: t("common.priority"),
      options: PRIORITIES.map((p) => ({ value: p, label: t(`status.priority.${p}`) })),
    },
    {
      key: "source",
      label: t("common.source"),
      options: LEAD_SOURCES.map((s) => ({ value: s, label: humanize(s) })),
    },
  ];

  const rows = data?.rows ?? [];

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        filters={filterDefs}
        actions={
          <>
            <ViewToggle />
            <Can do="lead.create">
              <Button render={<Link href="/leads/new" />}>
                <Plus className="size-4" />
                {t("common.create")}
              </Button>
            </Can>
          </>
        }
      />

      {isLoading ? (
        <div className="flex gap-3" aria-busy="true" aria-label={t("common.loading")}>
          {columns.map((c) => (
            <div
              key={c.id}
              className="shimmer h-72 w-72 shrink-0 rounded-lg border border-line-strong"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="border-line-strong bg-surface-raised rounded-lg border shadow-sm">
          <EmptyState
            title={t("leads.emptyTitle")}
            description={t("leads.emptyDescription")}
            action={
              <Can do="lead.create">
                <Button render={<Link href="/leads/new" />}>
                  <Plus className="size-4" />
                  {t("common.create")}
                </Button>
              </Can>
            }
          />
        </div>
      ) : (
        <KanbanBoard
          columns={columns}
          items={rows}
          getItemId={(l) => l.id}
          getItemColumn={(l) => l.status}
          renderCard={(l) => <LeadCard lead={l} />}
          onMove={(id, toColumn) =>
            changeStatus.mutate(
              { id, status: toColumn as (typeof LEAD_KANBAN_STATUSES)[number] },
              {
                onError: (e) => {
                  // Dragging to "converted" under an enforced conversion gate: offer
                  // the approval request instead of a dead-end toast.
                  const g = gateFromError(e);
                  if (g) setGate({ payload: g, name: rows.find((r) => r.id === id)?.name ?? "" });
                },
              },
            )
          }
          renderColumnFooter={(_id, items) =>
            items.length ? (
              <span className="text-muted-foreground tabular text-xs font-medium">
                {fmt.money(items.reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0))}
              </span>
            ) : null
          }
        />
      )}

      <ApprovalGateDialog
        gate={gate?.payload ?? null}
        recordName={gate?.name ?? ""}
        onOpenChange={(o) => {
          if (!o) setGate(null);
        }}
      />
    </div>
  );
}
