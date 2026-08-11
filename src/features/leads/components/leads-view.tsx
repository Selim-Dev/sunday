"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, List, Columns3 } from "lucide-react";
import { useMemo, useState } from "react";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { parseApprovalGate, type ApprovalGatePayload } from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import { Can } from "@/components/shared/can";
import { useCan } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { DataTable } from "@/components/shared/data-table/data-table";
import { TableBulkActions } from "@/components/shared/data-table/bulk-actions";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { LEAD_SOURCES, LEAD_STATUSES, PRIORITIES } from "@/lib/enums";
import { humanize } from "@/lib/humanize";
import { useTagOptions } from "@/features/tags/hooks/use-tags";
import { leadColumns } from "./lead-table-columns";
import { useLeads } from "../hooks/use-leads";
import { bulkUpdateLeads, changeLeadStatus } from "../api/actions";

function ViewToggle() {
  const t = useT();
  const search = useSearchParams().toString();
  const qs = search ? `?${search}` : "";
  return (
    <div className="border-line-strong bg-surface-raised inline-flex items-center rounded-md border p-0.5 shadow-sm">
      <Button
        variant="secondary"
        size="icon-sm"
        render={<Link href={`/leads${qs}`} />}
        aria-label={t("common.table")}
        aria-current="page"
      >
        <List className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        render={<Link href={`/leads/board${qs}`} />}
        aria-label={t("common.board")}
      >
        <Columns3 className="size-4" />
      </Button>
    </div>
  );
}

export function LeadsView() {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useLeads(params);
  const canEdit = useCan("lead", "edit");
  const canAssign = useCan("lead", "assign");
  const canArchive = useCan("lead", "delete");
  const canBulk = canEdit || canAssign || canArchive;
  const tagOptions = useTagOptions();
  const [gate, setGate] = useState<{ payload: ApprovalGatePayload; name: string } | null>(null);
  const columns = useMemo(
    () =>
      leadColumns(t, fmt, {
        canEditStatus: canEdit,
        onStatusChange: async (id, status) => {
          const res = await changeLeadStatus({ id, status: status as never });
          if (!res.ok) {
            const g = parseApprovalGate(res.fieldErrors);
            if (g) {
              setGate({ payload: g, name: data?.rows.find((r) => r.id === id)?.name ?? "" });
              // The gate dialog takes over; report success so the inline cell stays silent.
              return { ok: true, data: null };
            }
          }
          if (res.ok) refetch();
          return res;
        },
      }),
    [t, fmt, canEdit, refetch, data],
  );

  const filterDefs: FilterDef[] = [
    {
      key: "status",
      label: t("common.status"),
      options: LEAD_STATUSES.map((s) => ({ value: s, label: t(`status.lead.${s}`) })),
    },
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
    ...(tagOptions.length ? [{ key: "tag", label: t("tags.filter"), options: tagOptions }] : []),
  ];

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        module="lead"
        filters={filterDefs}
        archivable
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

      <DataTable
        columns={columns}
        data={data?.rows ?? []}
        total={data?.total ?? 0}
        page={params.page}
        pageSize={params.pageSize}
        sort={params.sort}
        isLoading={isLoading || isFetching}
        isError={isError}
        onRetry={() => refetch()}
        onParamChange={params.setParam}
        getRowId={(row) => row.id}
        tableId="leads"
        onRowClick={(row) => router.push(`/leads/${row.id}`)}
        bulkActions={
          canBulk
            ? (ctx) => (
                <TableBulkActions
                  count={ctx.selectedIds.length}
                  clear={ctx.clear}
                  statusLabel={t("common.status")}
                  statusOptions={
                    canEdit
                      ? LEAD_STATUSES.map((s) => ({ value: s, label: t(`status.lead.${s}`) }))
                      : []
                  }
                  canAssign={canAssign}
                  canArchive={canArchive}
                  tagModule={canEdit ? "lead" : undefined}
                  selectedIds={ctx.selectedIds}
                  run={(input) => bulkUpdateLeads({ ids: ctx.selectedIds, ...input })}
                  onDone={() => refetch()}
                />
              )
            : undefined
        }
        emptyState={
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
        }
      />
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
