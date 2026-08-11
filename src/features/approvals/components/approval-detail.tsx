"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2, X } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useSessionUser } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { StatusBadge } from "@/components/shared/status-badge";
import { RecordDetailLayout, SectionCard, FieldRow } from "@/components/shared/record-detail-layout";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { useCancelApproval, useDecideApproval } from "../hooks/use-approvals";
import { RECORD_ROUTE } from "@/lib/routes";
import { type ApprovalDTO } from "../types";

export function ApprovalDetail({ approval }: { approval: ApprovalDTO }) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const user = useSessionUser();
  const decide = useDecideApproval();
  const cancel = useCancelApproval();
  const reasonId = useId();
  const [reason, setReason] = useState("");

  const isApprover = approval.approver?.id === user.userId;
  const isRequester = approval.requestedBy?.id === user.userId;
  const pending = approval.status === "submitted";
  const busy = decide.isPending || cancel.isPending;
  const recordHref = `${RECORD_ROUTE[approval.relatedType] ?? "/leads"}/${approval.relatedId}`;

  async function approve() {
    await decide.mutateAsync({ id: approval.id, decision: "approved" });
    toast.success(t("status.approval.approved"));
    router.refresh();
  }
  async function reject() {
    await decide.mutateAsync({
      id: approval.id,
      decision: "rejected",
      comment: reason.trim() || undefined,
    });
    toast.success(t("status.approval.rejected"));
    router.refresh();
  }
  async function doCancel() {
    await cancel.mutateAsync({ id: approval.id });
    router.refresh();
  }

  return (
    <RecordDetailLayout
      title={t(`approvals.typeLabel.${approval.type}`)}
      subtitle={approval.relatedName}
      badges={<StatusBadge entity="approval" value={approval.status} />}
      actions={
        <>
          <Button variant="outline" render={<Link href={recordHref} />}>
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t("approvals.backToRecord")}
          </Button>
          {pending && isApprover ? (
            <>
              <Button disabled={busy} onClick={approve}>
                {decide.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                {t("approvals.approve")}
              </Button>
              <AlertDialog>
                <AlertDialogTrigger render={<Button variant="destructive" disabled={busy} />}>
                  <X className="size-4" />
                  {t("approvals.reject")}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("approvals.rejectTitle")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t(`approvals.typeLabel.${approval.type}`)}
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
          ) : pending && isRequester ? (
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="ghost" disabled={busy} />}>
                {t("common.cancel")}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("common.cancel")}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t(`approvals.typeLabel.${approval.type}`)}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("common.no")}</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={doCancel}>
                    {t("common.yes")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </>
      }
    >
      <div className="bg-surface-raised border-line-strong rounded-md border shadow-sm">
        <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3">
          <FieldRow label={t("approvals.requestedBy")} value={approval.requestedBy?.name} />
          <FieldRow label={t("approvals.approver")} value={approval.approver?.name} />
          {approval.amount != null && (
            <FieldRow
              label={t("common.value")}
              value={<span className="tabular font-mono">{fmt.money(approval.amount)}</span>}
            />
          )}
          <FieldRow label={t("approvals.submitted")} value={approval.submittedAt ? fmt.dateTime(approval.submittedAt) : "—"} />
          {approval.decisionAt && <FieldRow label={t("approvals.decided")} value={fmt.dateTime(approval.decisionAt)} />}
          <FieldRow
            label={t("approvals.record")}
            value={
              approval.relatedName ? (
                <Link
                  href={recordHref}
                  className="rounded-sm hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {approval.relatedName}
                </Link>
              ) : undefined
            }
          />
        </div>
      </div>

      {approval.requestComment && (
        <SectionCard title={t("approvals.requestComment")}>
          <p className="text-sm whitespace-pre-wrap">{approval.requestComment}</p>
        </SectionCard>
      )}
      {approval.approvalComment && (
        <SectionCard title={t("approvals.decisionComment")}>
          <p className="text-sm whitespace-pre-wrap">{approval.approvalComment}</p>
        </SectionCard>
      )}
    </RecordDetailLayout>
  );
}
