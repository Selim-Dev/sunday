"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useMemo } from "react";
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
import { ACCOUNT_STATUSES } from "@/lib/enums";
import { useTagOptions } from "@/features/tags/hooks/use-tags";
import { accountColumns } from "./account-table-columns";
import { useAccounts } from "../hooks/use-accounts";
import { bulkUpdateAccounts, changeAccountStatus } from "../api/actions";

export function AccountsView() {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useAccounts(params);
  const canEdit = useCan("account", "edit");
  const canAssign = useCan("account", "assign");
  const canArchive = useCan("account", "delete");
  const canBulk = canEdit || canAssign || canArchive;
  const tagOptions = useTagOptions();
  const columns = useMemo(
    () =>
      accountColumns(t, fmt, {
        canEditStatus: canEdit,
        onStatusChange: async (id, status) => {
          const res = await changeAccountStatus({ id, status: status as never });
          if (res.ok) refetch();
          return res;
        },
      }),
    [t, fmt, canEdit, refetch],
  );

  const filterDefs: FilterDef[] = [
    {
      key: "status",
      label: t("common.status"),
      options: ACCOUNT_STATUSES.map((s) => ({ value: s, label: t(`status.account.${s}`) })),
    },
    ...(tagOptions.length ? [{ key: "tag", label: t("tags.filter"), options: tagOptions }] : []),
  ];

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        module="account"
        filters={filterDefs}
        archivable
        actions={
          <Can do="account.create">
            <Button render={<Link href="/accounts/new" />}>
              <Plus className="size-4" />
              {t("common.create")}
            </Button>
          </Can>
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
        tableId="accounts"
        onRowClick={(row) => router.push(`/accounts/${row.id}`)}
        bulkActions={
          canBulk
            ? (ctx) => (
                <TableBulkActions
                  count={ctx.selectedIds.length}
                  clear={ctx.clear}
                  statusLabel={t("common.status")}
                  statusOptions={
                    canEdit
                      ? ACCOUNT_STATUSES.map((s) => ({ value: s, label: t(`status.account.${s}`) }))
                      : []
                  }
                  canAssign={canAssign}
                  canArchive={canArchive}
                  tagModule={canEdit ? "account" : undefined}
                  selectedIds={ctx.selectedIds}
                  run={(input) => bulkUpdateAccounts({ ids: ctx.selectedIds, ...input })}
                  onDone={() => refetch()}
                />
              )
            : undefined
        }
        emptyState={
          <EmptyState
            title={t("nav.accounts")}
            description={t("accounts.emptyDescription")}
            action={
              <Can do="account.create">
                <Button render={<Link href="/accounts/new" />}>
                  <Plus className="size-4" />
                  {t("common.create")}
                </Button>
              </Can>
            }
          />
        }
      />
    </div>
  );
}
