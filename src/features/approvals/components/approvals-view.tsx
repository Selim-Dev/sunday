"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useSessionUser, useCan } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { RECORD_ROUTE } from "@/lib/routes";
import { type ApprovalTab, type ApprovalDTO } from "../types";
import { useApprovals, useDecideApproval, useCancelApproval } from "../hooks/use-approvals";
import { CreateApprovalDialog } from "./create-approval-dialog";

function ApprovalRow({ a }: { a: ApprovalDTO }) {
  const t = useT();
  const fmt = useFormat();
  const user = useSessionUser();
  const decide = useDecideApproval();
  const cancel = useCancelApproval();
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const isApprover = a.approver?.id === user.userId;
  const isRequester = a.requestedBy?.id === user.userId;
  const pending = a.status === "submitted";
  const busy = decide.isPending || cancel.isPending;

  function approve() {
    decide.mutate(
      { id: a.id, decision: "approved" },
      { onSuccess: () => toast.success(t("status.approval.approved")) },
    );
  }
  function reject() {
    decide.mutate(
      { id: a.id, decision: "rejected", comment: reason.trim() || undefined },
      { onSuccess: () => toast.success(t("status.approval.rejected")) },
    );
  }

  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">{t(`approvals.typeLabel.${a.type}`)}</span>
              <StatusBadge entity="approval" value={a.status} />
            </div>
            {a.relatedName && (
              <Link
                href={`${RECORD_ROUTE[a.relatedType] ?? "/leads"}/${a.relatedId}`}
                className="text-muted-foreground rounded-sm text-sm hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {a.relatedName}
              </Link>
            )}
          </div>
          {a.amount != null && (
            <span className="tabular font-mono text-sm">{fmt.money(a.amount)}</span>
          )}
        </div>

        <p className="text-muted-foreground text-xs">
          {a.requestedBy?.name}{" "}
          <ArrowRight
            className="mx-0.5 inline size-3.5 align-middle rtl:rotate-180"
            aria-hidden="true"
          />{" "}
          {a.approver?.name} · {fmt.relative(a.submittedAt ?? a.createdAt)}
        </p>
        {a.requestComment && <p className="text-sm">{a.requestComment}</p>}
        {a.approvalComment && (
          <p className="text-muted-foreground border-s-2 border-line-strong ps-2 text-sm">
            {a.approvalComment}
          </p>
        )}

        {pending && (isApprover || isRequester) && (
          <div className="flex items-center gap-2 pt-1">
            {isApprover && (
              <>
                <Button size="sm" disabled={busy} onClick={approve}>
                  {decide.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  {t("approvals.approve")}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger
                    render={<Button size="sm" variant="destructive" disabled={busy} />}
                  >
                    <X className="size-4" />
                    {t("approvals.reject")}
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("approvals.rejectTitle")}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t(`approvals.typeLabel.${a.type}`)}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-1.5">
                      <Label htmlFor={reasonId}>{t("approvals.rejectReason")}</Label>
                      <Textarea
                        id={reasonId}
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={t("approvals.rejectReasonPlaceholder")}
                      />
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={reject}>
                        {t("approvals.reject")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
            {isRequester && !isApprover && (
              <AlertDialog>
                <AlertDialogTrigger
                  render={<Button size="sm" variant="ghost" disabled={busy} />}
                >
                  {t("common.cancel")}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("common.cancel")}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t(`approvals.typeLabel.${a.type}`)}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("common.no")}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => cancel.mutate({ id: a.id })}
                    >
                      {t("common.yes")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ApprovalsView() {
  const t = useT();
  const params = useTableParams();
  const canApprove = useCan("approval", "approve");
  const tab = (params.filters.tab as ApprovalTab) ?? "pending";
  const { data, isLoading, isFetching, isError, refetch } = useApprovals(tab, params.page);

  const tabs: { value: ApprovalTab; label: string }[] = [
    ...(canApprove ? [{ value: "all" as ApprovalTab, label: t("common.all") }] : []),
    { value: "pending", label: t("approvals.tabPending") },
    { value: "submitted", label: t("approvals.tabSubmitted") },
  ];

  const rows = data?.rows ?? [];
  const pageCount = Math.max(1, Math.ceil((data?.total ?? 0) / 40));

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => params.setFilter("tab", v)}>
          <TabsList>
            {tabs.map((b) => (
              <TabsTrigger key={b.value} value={b.value}>
                {b.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <CreateApprovalDialog />
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="shimmer h-36 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title={t("nav.approvals")}
          description={t("common.errorLoading")}
          action={
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState title={t("nav.approvals")} description={t("approvals.emptyDescription")} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((a) => (
            <ApprovalRow key={a.id} a={a} />
          ))}
        </div>
      )}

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
