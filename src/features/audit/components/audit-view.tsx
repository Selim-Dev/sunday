"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { humanize } from "@/lib/humanize";
import { useFormat } from "@/components/providers/format-provider";
import { AUDIT_ACTIONS } from "@/lib/enums";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AuditEntry, AuditListResult } from "../api/queries";

const ENTITY_TYPES = ["Lead", "Contact", "Account", "Opportunity", "Task", "Approval", "Note", "Attachment", "User", "Role"];

function formatValue(v: unknown): string {
  if (v == null || v === "") return "∅";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function Change({ entry }: { entry: AuditEntry }) {
  const after = entry.after ?? {};
  const before = entry.before ?? {};
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  if (!keys.length)
    return (
      <span className="text-muted-foreground/60" aria-hidden="true">
        —
      </span>
    );
  return (
    <ul className="tabular flex flex-col gap-1 font-mono text-[11px]">
      {keys.map((k) => {
        const hadBefore = k in before && before[k] != null && before[k] !== "";
        const hasAfter = k in after && after[k] != null && after[k] !== "";
        return (
          <li key={k} className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-muted-foreground font-sans">{k}</span>
            {hadBefore && (
              <span className="bg-destructive/12 text-destructive inline-flex items-center rounded-sm px-1 py-px line-through">
                {formatValue(before[k])}
              </span>
            )}
            {hadBefore && hasAfter && (
              <span className="text-muted-foreground/60" aria-hidden="true">
                →
              </span>
            )}
            {hasAfter && (
              <span className="bg-success/12 text-success inline-flex items-center rounded-sm px-1 py-px">
                {formatValue(after[k])}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function AuditView() {
  const t = useT();
  const fmt = useFormat();
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["audit", { page: params.page, ...params.filters, q: params.q }],
    queryFn: async (): Promise<AuditListResult> => {
      const sp = new URLSearchParams();
      sp.set("page", String(params.page));
      if (params.q) sp.set("q", params.q);
      for (const [k, v] of Object.entries(params.filters)) if (v) sp.set(k, v);
      const res = await fetch(`/api/audit?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const filterDefs: FilterDef[] = [
    { key: "action", label: t("audit.action"), options: AUDIT_ACTIONS.map((a) => ({ value: a, label: humanize(a) })) },
    { key: "entityType", label: t("audit.type"), options: ENTITY_TYPES.map((e) => ({ value: e, label: e })) },
  ];

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / params.pageSize));

  return (
    <div className="space-y-4 p-6">
      <FilterBar filters={filterDefs} />
      <div className="border-line-strong bg-surface-raised overflow-hidden rounded-md border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-muted-foreground text-[11px] uppercase">{t("audit.time")}</TableHead>
              <TableHead className="text-muted-foreground text-[11px] uppercase">{t("audit.user")}</TableHead>
              <TableHead className="text-muted-foreground text-[11px] uppercase">{t("audit.action")}</TableHead>
              <TableHead className="text-muted-foreground text-[11px] uppercase">{t("audit.record")}</TableHead>
              <TableHead className="text-muted-foreground text-[11px] uppercase">{t("audit.change")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 5 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="shimmer h-4 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : isError ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="h-48 p-0">
                  <EmptyState
                    title={t("nav.audit")}
                    description={t("common.errorLoading")}
                    action={
                      <Button variant="outline" size="sm" onClick={() => refetch()}>
                        {t("common.retry")}
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="h-48 p-0">
                  <EmptyState title={t("nav.audit")} description={t("common.noResults")} />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((e) => (
                <TableRow key={e.id} className="hover:bg-hover align-top">
                  <TableCell className="tabular text-muted-foreground font-mono text-xs whitespace-nowrap">
                    {fmt.dateTime(e.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {e.userName ?? <span className="text-muted-foreground/60">{t("common.none")}</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {humanize(e.action)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {e.entityType ? (
                      <span>
                        <span className="text-muted-foreground">{e.entityType}</span>{" "}
                        {e.entityName}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/60">{t("common.none")}</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-[320px]">
                    <Change entry={e} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {pageCount > 1 && (
        <div className="text-muted-foreground flex items-center justify-end gap-2 text-sm">
          <span className="tabular font-mono text-xs">
            {params.page} / {pageCount}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("common.previous")}
            disabled={params.page <= 1 || isFetching}
            onClick={() => params.setParam("page", params.page - 1)}
          >
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("common.next")}
            disabled={params.page >= pageCount || isFetching}
            onClick={() => params.setParam("page", params.page + 1)}
          >
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Button>
        </div>
      )}
    </div>
  );
}
