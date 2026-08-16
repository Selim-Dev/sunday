"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, ChevronDown, Pencil, RotateCcw } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { ReadOnlyBadge } from "@/components/shared/read-only-badge";
import { Can } from "@/components/shared/can";
import { ReassignDialog } from "@/components/shared/reassign-dialog";
import { parseApprovalGate, type ApprovalGatePayload } from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { LEAD_STATUSES } from "@/lib/enums";
import { assignLead, changeLeadStatus, deleteLead, restoreLead } from "../api/actions";
import { ConvertLeadDialog } from "./convert-lead-dialog";
import type { LeadDTO } from "../types";

export function LeadDetailActions({ lead }: { lead: LeadDTO }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [gate, setGate] = useState<ApprovalGatePayload | null>(null);

  function setStatus(status: (typeof LEAD_STATUSES)[number]) {
    start(async () => {
      const res = await changeLeadStatus({ id: lead.id, status });
      if (!res.ok) {
        // Marking a lead "converted" clears the same gate as the Convert dialog.
        const payload = parseApprovalGate(res.fieldErrors);
        if (payload) setGate(payload);
        else toast.error(res.error);
      } else {
        toast.success(t("leads.statusChanged"));
        router.refresh();
      }
    });
  }

  function onArchive() {
    start(async () => {
      const res = await deleteLead({ id: lead.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.archive"));
        router.push("/leads");
      }
    });
  }

  function onRestore() {
    start(async () => {
      const res = await restoreLead({ id: lead.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.restore"));
        router.refresh();
      }
    });
  }

  // Reached through a share (an @mention): read access only, so every write
  // action below would be rejected server-side.
  if (lead.readOnly) return <ReadOnlyBadge />;

  if (lead.isDeleted) {
    return (
      <Can do="lead.delete">
        <Button disabled={pending} onClick={onRestore}>
          <RotateCcw className="size-4" />
          {t("common.restore")}
        </Button>
      </Can>
    );
  }

  const canConvert = lead.status !== "converted" && lead.status !== "lost";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ApprovalGateDialog
        gate={gate}
        recordName={lead.name}
        onOpenChange={(open) => {
          if (!open) setGate(null);
        }}
      />
      <Can do="lead.edit">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" disabled={pending} />}>
            {t("common.status")}
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {LEAD_STATUSES.map((s) => (
              <DropdownMenuItem key={s} onClick={() => setStatus(s)} disabled={s === lead.status}>
                {t(`status.lead.${s}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </Can>

      <Can do="lead.edit">
        <Button variant="outline" render={<Link href={`/leads/${lead.id}/edit`} />}>
          <Pencil className="size-4" />
          {t("common.edit")}
        </Button>
      </Can>

      <Can do="lead.assign">
        <ReassignDialog
          currentOwnerId={lead.ownerId}
          action={(userId) => assignLead({ id: lead.id, ownerId: userId })}
        />
      </Can>

      {canConvert && (
        <Can do="opportunity.create">
          <ConvertLeadDialog lead={lead} />
        </Can>
      )}

      <Can do="lead.delete">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={t("common.archive")} />}>
            <Archive className="size-4" />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.archive")}?</AlertDialogTitle>
              <AlertDialogDescription>
                {t("leads.archiveConfirm").replace("{name}", lead.name)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={pending} onClick={onArchive}>
                {t("common.archive")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Can>
    </div>
  );
}
