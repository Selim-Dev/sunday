"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { useT } from "@/lib/i18n/provider";
import { useSessionUser, useCan } from "@/components/providers/session-provider";
import { scopeFor } from "@/lib/rbac";
import { Can } from "@/components/shared/can";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/shared/data-table/data-table";
import { TableBulkActions } from "@/components/shared/data-table/bulk-actions";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TASK_STATUSES } from "@/lib/enums";
import type { TaskBucket } from "../types";
import { taskColumns } from "./task-table-columns";
import { useTasks, useCompleteTask, useRestoreTask } from "../hooks/use-tasks";
import { bulkUpdateTasks, changeTaskStatus } from "../api/actions";

export function TasksView() {
  const t = useT();
  const router = useRouter();
  const user = useSessionUser();
  const params = useTableParams();
  const complete = useCompleteTask();
  const restore = useRestoreTask();

  const taskScope = scopeFor(user.permissions, "task") ?? "own";
  const showTeam = taskScope === "team" || taskScope === "all";
  const canEdit = useCan("task", "edit");
  const canArchive = useCan("task", "delete");
  const canBulk = canEdit || canArchive;

  const buckets: { value: TaskBucket; label: string }[] = [
    { value: "mine", label: t("tasks.myTasks") },
    ...(showTeam ? [{ value: "team" as TaskBucket, label: t("tasks.team") }] : []),
    { value: "dueToday", label: t("common.dueToday") },
    { value: "overdue", label: t("common.overdue") },
    { value: "completed", label: t("common.completed") },
    ...(canArchive ? [{ value: "archived" as TaskBucket, label: t("common.viewArchived") }] : []),
  ];

  const bucket = (params.filters.bucket as TaskBucket) ?? "mine";
  const archived = bucket === "archived";
  const { data, isLoading, isFetching, isError, refetch } = useTasks({
    bucket,
    page: params.page,
    pageSize: params.pageSize,
    q: params.q,
    sort: params.sort,
  });

  const columns = useMemo(
    () =>
      taskColumns(t, (id) => complete.mutate({ id }), {
        canEditStatus: canEdit && !archived,
        archived,
        onRestore: canArchive ? (id) => restore.mutate({ id }) : undefined,
        onStatusChange: async (id, status) => {
          const res = await changeTaskStatus({ id, status: status as never });
          if (res.ok) refetch();
          return res;
        },
      }),
    [t, complete, restore, canEdit, canArchive, archived, refetch],
  );

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={bucket} onValueChange={(v) => params.setFilter("bucket", v)}>
          <TabsList>
            {buckets.map((b) => (
              <TabsTrigger key={b.value} value={b.value}>
                {b.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Can do="task.create">
          <Button render={<Link href="/tasks/new" />}>
            <Plus className="size-4" />
            {t("common.create")}
          </Button>
        </Can>
      </div>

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
        tableId="tasks"
        onRowClick={(row) => router.push(`/tasks/${row.id}`)}
        emptyState={<EmptyState title={t("nav.tasks")} description={t("tasks.emptyDescription")} />}
        bulkActions={
          canBulk && !archived
            ? (ctx) => (
                <TableBulkActions
                  count={ctx.selectedIds.length}
                  clear={ctx.clear}
                  statusLabel={t("common.status")}
                  statusOptions={
                    canEdit
                      ? TASK_STATUSES.map((s) => ({ value: s, label: t(`status.task.${s}`) }))
                      : []
                  }
                  canAssign={canEdit}
                  canArchive={canArchive}
                  run={(input) => bulkUpdateTasks({ ids: ctx.selectedIds, ...input })}
                  onDone={() => refetch()}
                />
              )
            : undefined
        }
      />
    </div>
  );
}
