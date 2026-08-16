"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, ChevronDown, Pencil, RotateCcw, Trophy, XCircle } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { ReadOnlyBadge } from "@/components/shared/read-only-badge";
import { Can } from "@/components/shared/can";
import { ReassignDialog } from "@/components/shared/reassign-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { OPPORTUNITY_STAGES } from "@/lib/enums";
import { parseApprovalGate, type ApprovalGatePayload } from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import {
  assignOpportunity,
  deleteOpportunity,
  markLost,
  markWon,
  moveOpportunityStage,
  restoreOpportunity,
} from "../api/actions";
import type { OpportunityDTO } from "../types";

const OPEN_STAGES = OPPORTUNITY_STAGES.filter((s) => s !== "won" && s !== "lost");

export function OpportunityDetailActions({ opportunity }: { opportunity: OpportunityDTO }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [lostOpen, setLostOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [gate, setGate] = useState<ApprovalGatePayload | null>(null);
  const closed = opportunity.stage === "won" || opportunity.stage === "lost";

  function setStage(stage: (typeof OPPORTUNITY_STAGES)[number]) {
    start(async () => {
      const res = await moveOpportunityStage({ id: opportunity.id, stage });
      if (!res.ok) {
        const g = parseApprovalGate(res.fieldErrors);
        if (g) {
          setGate(g);
          return;
        }
        toast.error(res.error);
        return;
      }
      toast.success(t("actions.stageUpdated"));
      router.refresh();
    });
  }
  function won() {
    start(async () => {
      const res = await markWon({ id: opportunity.id });
      if (!res.ok) {
        const g = parseApprovalGate(res.fieldErrors);
        if (g) {
          setGate(g);
          return;
        }
        toast.error(res.error);
        return;
      }
      toast.success(t("actions.markedWon"));
      router.refresh();
    });
  }
  function lost() {
    start(async () => {
      const res = await markLost({ id: opportunity.id, lostReason: reason });
      if (!res.ok) {
        const g = parseApprovalGate(res.fieldErrors);
        if (g) {
          // Keep the typed reason so a retry after approval doesn't lose it.
          setGate(g);
          setLostOpen(false);
          return;
        }
        toast.error(res.error);
        return;
      }
      toast.success(t("actions.statusUpdated"));
      setLostOpen(false);
      setReason("");
      router.refresh();
    });
  }
  function onArchive() {
    start(async () => {
      const res = await deleteOpportunity({ id: opportunity.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.archive"));
        router.push("/opportunities");
      }
    });
  }
  function onRestore() {
    start(async () => {
      const res = await restoreOpportunity({ id: opportunity.id });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(t("common.restore"));
        router.refresh();
      }
    });
  }

  // Reached through a share (an @mention): read access only, so every write
  // action below would be rejected server-side.
  if (opportunity.readOnly) return <ReadOnlyBadge />;

  if (opportunity.isDeleted) {
    return (
      <Can do="opportunity.delete">
        <Button disabled={pending} onClick={onRestore}>
          <RotateCcw className="size-4" />
          {t("common.restore")}
        </Button>
      </Can>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Can do="opportunity.edit">
        {!closed && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" disabled={pending} />}>
              {t("common.stage")}
              <ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {OPEN_STAGES.map((s) => (
                <DropdownMenuItem key={s} onClick={() => setStage(s)} disabled={s === opportunity.stage}>
                  {t(`status.opportunity.${s}`)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </Can>

      <Can do="opportunity.edit">
        <Button variant="outline" render={<Link href={`/opportunities/${opportunity.id}/edit`} />}>
          <Pencil className="size-4" />
          {t("common.edit")}
        </Button>
      </Can>

      <Can do="opportunity.assign">
        <ReassignDialog
          currentOwnerId={opportunity.ownerId}
          action={(userId) => assignOpportunity({ id: opportunity.id, ownerId: userId })}
        />
      </Can>

      {!closed && (
        <Can do="opportunity.edit">
          <Button variant="outline" disabled={pending} onClick={() => setLostOpen(true)}>
            <XCircle className="size-4" />
            {t("common.markLost")}
          </Button>
          <Button disabled={pending} onClick={won}>
            <Trophy className="size-4" />
            {t("common.markWon")}
          </Button>
        </Can>
      )}

      <Can do="opportunity.delete">
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={t("common.archive")} />}>
            <Archive className="size-4" />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.archive")}?</AlertDialogTitle>
              <AlertDialogDescription>
                {t("leads.archiveConfirm").replace("{name}", opportunity.name)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={onArchive}>{t("common.archive")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Can>

      <Dialog open={lostOpen} onOpenChange={setLostOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">{t("common.markLost")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="lost-reason">{t("common.lostReason")}</Label>
            <Textarea
              id="lost-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("common.whyLost")}
              rows={3}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setLostOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={pending || !reason.trim()}
              onClick={lost}
            >
              {pending ? t("common.saving") : t("common.markLost")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ApprovalGateDialog
        gate={gate}
        recordName={opportunity.name}
        onOpenChange={(o) => {
          if (!o) setGate(null);
        }}
      />
    </div>
  );
}
