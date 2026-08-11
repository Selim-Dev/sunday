"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AtSign, CheckCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { RECORD_ROUTE } from "@/lib/routes";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { NotificationDTO } from "../api/queries";
import { useNotifications, useMarkAllRead, useMarkRead } from "../hooks/use-notifications";

const PAGE_SIZE = 30;

export function NotificationsView() {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const params = useTableParams();
  const typeFilter = params.filters.type;
  const tab = typeFilter === "commentMention" ? "mentions" : "all";
  const { data, isLoading, isFetching, isError, refetch } = useNotifications(
    params.page,
    typeFilter,
  );
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  function open(n: NotificationDTO) {
    if (!n.isRead) markRead.mutate(n.id);
    const route = n.relatedType ? RECORD_ROUTE[n.relatedType] : undefined;
    if (route && n.relatedId) {
      router.push(`${route}/${n.relatedId}`);
    }
  }

  function markAllRead() {
    markAll.mutate(undefined, {
      onSuccess: () => toast.success(t("notifications.allMarkedRead")),
      onError: (e: Error) => toast.error(e.message),
    });
  }

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const unread = data?.unread ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-center justify-between gap-3">
        <Tabs
          value={tab}
          onValueChange={(v) => params.setFilter("type", v === "mentions" ? "commentMention" : null)}
        >
          <TabsList>
            <TabsTrigger value="all">{t("common.all")}</TabsTrigger>
            <TabsTrigger value="mentions">{t("notifications.mentions")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-3">
          {unread > 0 && (
            <span className="bg-accent-soft text-amber-ink ring-accent/20 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1">
              {t("notifications.unread").replace("{n}", String(unread))}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={markAllRead}
            disabled={markAll.isPending || unread === 0}
          >
            <CheckCheck className="size-4" />
            {t("notifications.markAllRead")}
          </Button>
        </div>
      </div>

      <div className="border-border bg-surface-raised divide-border divide-y overflow-hidden rounded-xl border shadow-sm">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 p-3.5">
              <Skeleton className="mt-1.5 size-2 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-72" />
                <Skeleton className="h-3 w-48" />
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
          <EmptyState
            title={t("nav.notifications")}
            description={
              tab === "mentions" ? t("notifications.noMentions") : t("notifications.emptyDescription")
            }
          />
        ) : (
          rows.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => open(n)}
              aria-label={n.isRead ? n.title : `Unread: ${n.title}`}
              className={cn(
                "hover:bg-hover focus-visible:ring-ring relative flex w-full cursor-pointer items-start gap-3 p-3.5 text-start transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none",
                !n.isRead && "bg-selected/40",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  n.isRead ? "bg-transparent" : "bg-accent",
                )}
              />
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", n.isRead ? "text-muted-foreground" : "text-foreground font-medium")}>
                  {n.type === "commentMention" && (
                    <AtSign className="text-amber-ink me-1 inline size-3.5 align-[-2px]" aria-hidden />
                  )}
                  {n.title}
                </p>
                {n.body && <p className="text-muted-foreground line-clamp-2 text-sm">{n.body}</p>}
              </div>
              <span className="text-muted-foreground tabular shrink-0 text-[11px]">
                {fmt.relative(n.createdAt)}
              </span>
            </button>
          ))
        )}
      </div>

      {pageCount > 1 && (
        <div className="text-muted-foreground flex items-center justify-end gap-2 text-sm">
          <span className="font-mono text-xs">
            {params.page} / {pageCount}
          </span>
          <Button variant="outline" size="icon-sm" disabled={params.page <= 1 || isFetching} onClick={() => params.setParam("page", params.page - 1)}>
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </Button>
          <Button variant="outline" size="icon-sm" disabled={params.page >= pageCount || isFetching} onClick={() => params.setParam("page", params.page + 1)}>
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Button>
        </div>
      )}
    </div>
  );
}
