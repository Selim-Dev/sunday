"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Clock3,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useCan } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ApprovalGatePayload } from "../gate";
import { useCreateApproval } from "../hooks/use-approvals";

/**
 * Shown when a close/convert action is blocked by a governance rule. Explains the
 * rule and offers a one-click approval request addressed to the suggested approver.
 */
export function ApprovalGateDialog({
  gate,
  recordName,
  onOpenChange,
}: {
  gate: ApprovalGatePayload | null;
  recordName: string;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const canRequest = useCan("approval", "create");
  const create = useCreateApproval();
  const [phase, setPhase] = useState<"explain" | "requested">("explain");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const viewLinkRef = useRef<HTMLAnchorElement>(null);
  const gateKey = gate?.relatedId;

  // Reset to the explain phase whenever a different record's gate opens.
  const [prevGateKey, setPrevGateKey] = useState(gateKey);
  if (gateKey !== prevGateKey) {
    setPrevGateKey(gateKey);
    setPhase("explain");
    setCreatedId(null);
  }

  useEffect(() => {
    if (phase === "requested") viewLinkRef.current?.focus();
  }, [phase]);

  async function request() {
    if (!gate?.suggestedApproverId) return;
    try {
      const res = await create.mutateAsync({
        type: gate.approvalType,
        relatedType: gate.relatedType,
        relatedId: gate.relatedId,
        approverId: gate.suggestedApproverId,
        amount: gate.estimatedValue,
        requestComment: undefined,
      });
      setCreatedId(res.id);
      setPhase("requested");
      router.refresh();
    } catch {
      // Error toast is surfaced by the mutation hook; keep the dialog open for retry.
    }
  }

  const approverName = gate?.suggestedApproverName ?? t("approvals.approver");
  const showCta = gate != null && canRequest && gate.reason !== "pending" && phase === "explain";

  return (
    <Dialog open={gate != null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {gate && phase === "explain" && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="bg-accent/15 text-amber-ink rounded-lg p-2">
                  <ShieldAlert className="size-5" aria-hidden="true" />
                </div>
                <DialogTitle className="font-display">{t("approvals.gateTitle")}</DialogTitle>
              </div>
            </DialogHeader>
            <div className="space-y-3">
              {recordName && <p className="text-sm font-medium">{recordName}</p>}
              <p className="text-muted-foreground text-sm">
                {gate.rule === "winLoss"
                  ? t("approvals.gateWinLossBody").replace(
                      "{threshold}",
                      fmt.money(gate.threshold ?? 0),
                    )
                  : t("approvals.gateLeadBody")}
              </p>
              {gate.rule === "winLoss" && (
                <div className="bg-surface-sunken border-border divide-border divide-y rounded-lg border">
                  <div className="flex justify-between px-3 py-2 text-sm">
                    <span className="text-muted-foreground">{t("approvals.gateValue")}</span>
                    <span className="tabular font-mono font-medium">
                      {fmt.money(gate.estimatedValue ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2 text-sm">
                    <span className="text-muted-foreground">{t("approvals.gateThreshold")}</span>
                    <span className="tabular text-muted-foreground font-mono">
                      {fmt.money(gate.threshold ?? 0)}
                    </span>
                  </div>
                </div>
              )}
              {gate.reason === "pending" && (
                <div
                  role="status"
                  className="bg-warning/10 text-warning flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
                >
                  <Clock3 className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">
                    {t("approvals.gatePendingBody").replace("{name}", approverName)}
                  </span>
                  {gate.pendingApprovalId && (
                    <Button
                      size="sm"
                      variant="outline"
                      render={<Link href={`/approvals/${gate.pendingApprovalId}`} />}
                    >
                      {t("approvals.gateViewApproval")}
                      <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              )}
              {gate.reason === "rejected" && (
                <div
                  role="status"
                  className="bg-destructive/10 text-destructive flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
                >
                  <ShieldX className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t("approvals.gateRejected")}</span>
                </div>
              )}
              {gate.reason === "approvedBelowAmount" && (
                <div
                  role="status"
                  className="bg-warning/10 text-warning flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
                >
                  <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {t("approvals.gateOutdated").replace(
                      "{amount}",
                      fmt.money(gate.approvedAmount ?? 0),
                    )}
                  </span>
                </div>
              )}
            </div>
            <DialogFooter>
              {showCta && !gate.suggestedApproverId && (
                <p className="text-muted-foreground self-center text-xs sm:me-auto">
                  {t("approvals.gateNoApprover")}
                </p>
              )}
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                {t("common.cancel")}
              </Button>
              {showCta && (
                <Button
                  onClick={request}
                  disabled={!gate.suggestedApproverId || create.isPending}
                >
                  {create.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  )}
                  {create.isPending ? t("common.saving") : t("approvals.gateRequestCta")}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
        {gate && phase === "requested" && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="bg-success/10 text-success rounded-lg p-2">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </div>
                <DialogTitle className="font-display">
                  {t("approvals.gateRequested")}
                </DialogTitle>
              </div>
            </DialogHeader>
            <p className="text-muted-foreground text-sm" role="status">
              {t("approvals.gatePendingBody").replace("{name}", approverName)}
            </p>
            <DialogFooter>
              {createdId && (
                <Button
                  variant="outline"
                  render={<Link href={`/approvals/${createdId}`} ref={viewLinkRef} />}
                >
                  {t("approvals.gateViewApproval")}
                  <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Button>
              )}
              <Button onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
