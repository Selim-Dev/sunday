"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Clock3, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { useCan } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { Button } from "@/components/ui/button";
import type { GovernanceStateDTO } from "../types";
import { useCreateApproval } from "../hooks/use-approvals";

/** Slim governance status banner shown at the top of gated record detail pages. */
export function GovernanceBanner({
  state,
  relatedType,
  relatedId,
  recordName,
}: {
  state: GovernanceStateDTO | null;
  relatedType: "Opportunity" | "Lead";
  relatedId: string;
  recordName: string;
}) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const canRequest = useCan("approval", "create");
  const create = useCreateApproval();

  if (!state || state.status === "notRequired") return null;
  // Exempt callers (approvers within scope, admins) are never blocked — showing
  // them an amber "approval needed" warning would be false. Keep the
  // informational pending/approved states visible.
  if (state.exempt && (state.status === "needed" || state.status === "rejected")) return null;

  const isOpportunity = relatedType === "Opportunity";
  const config = {
    needed: {
      tint: "border-warning/30 bg-warning/10 text-warning",
      icon: ShieldAlert,
      label: isOpportunity ? "approvals.governanceNeeded" : "approvals.governanceLeadNeeded",
    },
    pending: {
      tint: "border-warning/30 bg-warning/10 text-warning",
      icon: Clock3,
      label: "approvals.governancePending",
    },
    approved: {
      tint: "border-success/30 bg-success/10 text-success",
      icon: ShieldCheck,
      label: isOpportunity ? "approvals.governanceApproved" : "approvals.governanceLeadApproved",
    },
    rejected: {
      tint: "border-destructive/30 bg-destructive/10 text-destructive",
      icon: ShieldX,
      label: "approvals.governanceRejected",
    },
  }[state.status];
  const Icon = config.icon;

  const showCta =
    (state.status === "needed" || state.status === "rejected") && !state.exempt && canRequest;
  const showLink =
    (state.status === "pending" || state.status === "approved") && state.approvalId != null;

  const secondary =
    state.status === "needed" && state.approvedAmount != null
      ? t("approvals.gateOutdated").replace("{amount}", fmt.money(state.approvedAmount))
      : state.rule === "winLoss"
        ? t("approvals.gateWinLossBody").replace(
            "{threshold}",
            fmt.money(state.threshold ?? 0),
          )
        : t("approvals.gateLeadBody");

  function request() {
    if (!state?.suggestedApproverId) return;
    create.mutate(
      {
        type: state.rule === "winLoss" ? "opportunityWonLost" : "leadConversion",
        relatedType,
        relatedId,
        approverId: state.suggestedApproverId,
        amount: state.estimatedValue,
        requestComment: undefined,
      },
      { onSuccess: () => router.refresh() },
    );
  }

  return (
    <div
      role="status"
      className={cn("flex items-center gap-3 rounded-lg border px-4 py-3 text-sm", config.tint)}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          <span className="sr-only">{recordName}: </span>
          {t(config.label)}
        </p>
        <p className="text-muted-foreground text-xs">{secondary}</p>
      </div>
      {showLink && (
        <Button
          size="sm"
          variant="outline"
          render={<Link href={`/approvals/${state.approvalId}`} />}
        >
          {t("approvals.gateViewApproval")}
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
      )}
      {showCta && (
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Button
            size="sm"
            variant="outline"
            disabled={!state.suggestedApproverId || create.isPending}
            onClick={request}
          >
            {create.isPending ? t("common.saving") : t("approvals.gateRequestCta")}
          </Button>
          {!state.suggestedApproverId && (
            <span className="text-muted-foreground text-xs">
              {t("approvals.gateNoApprover")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
