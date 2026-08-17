"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { useT } from "@/lib/i18n/provider";
import { Can } from "@/components/shared/can";
import { useCan } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { DataTable } from "@/components/shared/data-table/data-table";
import { TableBulkActions } from "@/components/shared/data-table/bulk-actions";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { CONTACT_STATUSES, CONTACT_TYPES } from "@/lib/enums";
import { humanize } from "@/lib/humanize";
import { useTagOptions } from "@/features/tags/hooks/use-tags";
import { ImportDialog } from "@/features/import/components/import-dialog";
import { contactColumns } from "./contact-table-columns";
import { useContacts } from "../hooks/use-contacts";
import { bulkUpdateContacts, changeContactStatus } from "../api/actions";

export function ContactsView() {
  const t = useT();
  const router = useRouter();
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useContacts(params);
  const canEdit = useCan("contact", "edit");
  const canAssign = useCan("contact", "assign");
  const canArchive = useCan("contact", "delete");
  const canBulk = canEdit || canAssign || canArchive;
  const tagOptions = useTagOptions();
  const columns = useMemo(
    () =>
      contactColumns(t, {
        canEditStatus: canEdit,
        onStatusChange: async (id, status) => {
          const res = await changeContactStatus({ id, status: status as never });
          if (res.ok) refetch();
          return res;
        },
      }),
    [t, canEdit, refetch],
  );

  const filterDefs: FilterDef[] = [
    {
      key: "status",
      label: t("common.status"),
      options: CONTACT_STATUSES.map((s) => ({ value: s, label: t(`status.contact.${s}`) })),
    },
    {
      key: "contactType",
      label: t("common.type"),
      options: CONTACT_TYPES.map((c) => ({ value: c, label: humanize(c) })),
    },
    ...(tagOptions.length ? [{ key: "tag", label: t("tags.filter"), options: tagOptions }] : []),
  ];

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        module="contact"
        filters={filterDefs}
        archivable
        actions={
          <>
            <Can do="contact.import">
              <ImportDialog
                module="contact"
                label={t("nav.contacts")}
                onImported={() => refetch()}
              />
            </Can>
            <Can do="contact.create">
              <Button render={<Link href="/contacts/new" />}>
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
        tableId="contacts"
        onRowClick={(row) => router.push(`/contacts/${row.id}`)}
        bulkActions={
          canBulk
            ? (ctx) => (
                <TableBulkActions
                  count={ctx.selectedIds.length}
                  clear={ctx.clear}
                  statusLabel={t("common.status")}
                  statusOptions={
                    canEdit
                      ? CONTACT_STATUSES.map((s) => ({ value: s, label: t(`status.contact.${s}`) }))
                      : []
                  }
                  canAssign={canAssign}
                  canArchive={canArchive}
                  tagModule={canEdit ? "contact" : undefined}
                  selectedIds={ctx.selectedIds}
                  run={(input) => bulkUpdateContacts({ ids: ctx.selectedIds, ...input })}
                  onDone={() => refetch()}
                />
              )
            : undefined
        }
        emptyState={
          <EmptyState
            title={t("nav.contacts")}
            description={t("contacts.emptyDescription")}
            action={
              <Can do="contact.create">
                <Button render={<Link href="/contacts/new" />}>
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
