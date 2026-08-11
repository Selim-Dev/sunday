"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, List, Columns3 } from "lucide-react";
import { useMemo, useState } from "react";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { Can } from "@/components/shared/can";
import { useCan } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { DataTable } from "@/components/shared/data-table/data-table";
import { TableBulkActions } from "@/components/shared/data-table/bulk-actions";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { OPPORTUNITY_STAGES, PRIORITIES } from "@/lib/enums";
import { useTagOptions } from "@/features/tags/hooks/use-tags";
import { parseApprovalGate, type ApprovalGatePayload } from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import { opportunityColumns } from "./opportunity-table-columns";
import { useOpportunities } from "../hooks/use-opportunities";
import { bulkUpdateOpportunities, moveOpportunityStage } from "../api/actions";

function ViewToggle() {
  const t = useT();
  const search = useSearchParams().toString();
  const qs = search ? `?${search}` : "";
  return (
    <div className="border-border bg-card inline-flex items-center rounded-md border p-0.5">
      <Button variant="ghost" size="icon-sm" render={<Link href={`/opportunities${qs}`} />} aria-label={t("common.pipeline")}>
        <Columns3 className="size-4" />
      </Button>
      <Button variant="secondary" size="icon-sm" render={<Link href={`/opportunities/list${qs}`} />} aria-label={t("common.list")}>
        <List className="size-4" />
      </Button>
    </div>
  );
}

export function OpportunitiesListView() {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useOpportunities(params);
  const canEdit = useCan("opportunity", "edit");
  const canAssign = useCan("opportunity", "assign");
  const canArchive = useCan("opportunity", "delete");
  const canBulk = canEdit || canAssign || canArchive;
  const tagOptions = useTagOptions();
  const [gate, setGate] = useState<{ payload: ApprovalGatePayload; name: string } | null>(null);
  const columns = useMemo(
    () =>
      opportunityColumns(t, fmt, {
        canEditStage: canEdit,
        onStageChange: async (id, stage) => {
          const res = await moveOpportunityStage({ id, stage: stage as never });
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
      key: "stage",
      label: t("common.stage"),
      options: OPPORTUNITY_STAGES.map((s) => ({ value: s, label: t(`status.opportunity.${s}`) })),
    },
    {
      key: "priority",
      label: t("common.priority"),
      options: PRIORITIES.map((p) => ({ value: p, label: t(`status.priority.${p}`) })),
    },
    ...(tagOptions.length ? [{ key: "tag", label: t("tags.filter"), options: tagOptions }] : []),
  ];

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        module="opportunity"
        filters={filterDefs}
        archivable
        actions={
          <>
            <ViewToggle />
            <Can do="opportunity.create">
              <Button render={<Link href="/opportunities/new" />}>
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
        tableId="opportunities"
        onRowClick={(row) => router.push(`/opportunities/${row.id}`)}
        bulkActions={
          canBulk
            ? (ctx) => (
                <TableBulkActions
                  count={ctx.selectedIds.length}
                  clear={ctx.clear}
                  statusLabel={t("common.stage")}
                  statusOptions={
                    canEdit
                      ? OPPORTUNITY_STAGES.map((s) => ({
                          value: s,
                          label: t(`status.opportunity.${s}`),
                        }))
                      : []
                  }
                  canAssign={canAssign}
                  canArchive={canArchive}
                  tagModule={canEdit ? "opportunity" : undefined}
                  selectedIds={ctx.selectedIds}
                  run={(input) =>
                    bulkUpdateOpportunities({
                      ids: ctx.selectedIds,
                      action: input.action === "status" ? "stage" : input.action,
                      stage: input.status as never,
                      ownerId: input.ownerId,
                    })
                  }
                  onDone={() => refetch()}
                />
              )
            : undefined
        }
        emptyState={
          <EmptyState
            title={t("nav.opportunities")}
            description={t("common.noResults")}
            action={
              <Can do="opportunity.create">
                <Button render={<Link href="/opportunities/new" />}>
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
