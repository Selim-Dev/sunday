"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Activity as ActivityIcon,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  GitBranch,
  Phone,
  Sparkles,
  UserCog,
} from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { recordHref } from "@/lib/routes";
import { useFormat } from "@/components/providers/format-provider";
import { ACTIVITY_TYPES } from "@/lib/enums";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ActivityListResult } from "../api/global";

const ICONS: Record<string, typeof ActivityIcon> = {
  created: Sparkles,
  statusChange: GitBranch,
  stageChange: GitBranch,
  assignmentChange: UserCog,
  conversion: ArrowRightLeft,
  call: Phone,
  meeting: ActivityIcon,
};

export function ActivitiesView() {
  const t = useT();
  const fmt = useFormat();
  const params = useTableParams();
  const type = params.filters.type;

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["activities", { page: params.page, type }],
    queryFn: async (): Promise<ActivityListResult> => {
      const sp = new URLSearchParams();
      sp.set("page", String(params.page));
      sp.set("pageSize", String(params.pageSize));
      if (type) sp.set("type", type);
      const res = await fetch(`/api/activities?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const filterDefs: FilterDef[] = [
    {
      key: "type",
      label: t("common.activity"),
      options: ACTIVITY_TYPES.map((a) => ({ value: a, label: humanize(a) })),
    },
  ];

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / params.pageSize));

  return (
    <div className="space-y-4 p-6">
      <FilterBar filters={filterDefs} />

      <div className="border-border bg-surface-raised divide-border divide-y overflow-hidden rounded-xl border shadow-sm">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3.5">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-64" />
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
          ))
        ) : isError ? (
          <EmptyState
            title={t("common.errorLoading")}
            action={
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                {t("common.retry")}
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState title={t("nav.activities")} description={t("activities.emptyDescription")} />
        ) : (
          rows.map((a) => {
            const Icon = ICONS[a.type] ?? CircleDot;
            return (
              <Link
                key={a.id}
                href={recordHref(a.relatedType, a.relatedId) ?? "#"}
                className="hover:bg-hover focus-visible:ring-ring group relative flex items-start gap-3 p-3.5 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none"
              >
                <span className="bg-surface-sunken text-muted-foreground ring-border group-hover:text-amber-ink mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ring-1 transition-colors">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="text-foreground font-medium">{a.actor?.name ?? "System"}</span>{" "}
                    <span className="text-muted-foreground">
                      {humanize(a.type)} · {a.relatedType}
                    </span>
                  </p>
                  {(a.description || a.subject) && (
                    <p className="text-muted-foreground line-clamp-1 text-sm">
                      {a.description ?? a.subject}
                    </p>
                  )}
                </div>
                <span className="text-muted-foreground tabular shrink-0 text-[11px]">
                  {fmt.dateTime(a.occurredAt)}
                </span>
              </Link>
            );
          })
        )}
      </div>

      <div className="text-muted-foreground flex items-center justify-end gap-2 text-sm">
        <span className="font-mono text-xs">
          {params.page} / {pageCount}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={params.page <= 1 || isFetching}
          onClick={() => params.setParam("page", params.page - 1)}
        >
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={params.page >= pageCount || isFetching}
          onClick={() => params.setParam("page", params.page + 1)}
        >
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}
