"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, List, Columns3 } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { Can } from "@/components/shared/can";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { KanbanBoard, type KanbanColumnDef } from "@/components/shared/kanban/kanban-board";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { getStatusMeta } from "@/config/status";
import { OPPORTUNITY_STAGES, PRIORITIES } from "@/lib/enums";
import { useFormat } from "@/components/providers/format-provider";
import {
  gateFromError,
  parseApprovalGate,
  type ApprovalGatePayload,
} from "@/features/approvals/gate";
import { ApprovalGateDialog } from "@/features/approvals/components/approval-gate-dialog";
import { markLost } from "../api/actions";
import { OpportunityCard } from "./opportunity-card";
import { opportunityKeys, useOpportunityBoard, useMoveStage } from "../hooks/use-opportunities";

function ViewToggle() {
  const t = useT();
  const search = useSearchParams().toString();
  const qs = search ? `?${search}` : "";
  return (
    <div className="border-border bg-card inline-flex items-center rounded-md border p-0.5">
      <Button variant="secondary" size="icon-sm" render={<Link href={`/opportunities${qs}`} />} aria-label={t("common.pipeline")}>
        <Columns3 className="size-4" />
      </Button>
      <Button variant="ghost" size="icon-sm" render={<Link href={`/opportunities/list${qs}`} />} aria-label={t("common.list")}>
        <List className="size-4" />
      </Button>
    </div>
  );
}

export function OpportunityPipeline() {
  const t = useT();
  const fmt = useFormat();
  const qc = useQueryClient();
  const params = useTableParams();
  const { data, isLoading, isError, refetch } = useOpportunityBoard(params.filters);
  const move = useMoveStage(params.filters);
  const [gate, setGate] = useState<{ payload: ApprovalGatePayload; name: string } | null>(null);
  // Dropping a card into "lost" must capture the mandatory lost reason (the same
  // rule markLost enforces) — so we intercept that drop and open this dialog
  // instead of committing a reasonless stage move.
  const [lostDrop, setLostDrop] = useState<{ id: string; name: string } | null>(null);
  const [lostReason, setLostReason] = useState("");
  const [lostPending, setLostPending] = useState(false);

  const rows = data?.rows ?? [];

  function handleMove(id: string, toColumn: string) {
    if (toColumn === "lost") {
      setLostReason("");
      setLostDrop({ id, name: rows.find((r) => r.id === id)?.name ?? "" });
      return;
    }
    move.mutate(
      { id, stage: toColumn as (typeof OPPORTUNITY_STAGES)[number] },
      {
        onError: (e) => {
          const g = gateFromError(e);
          if (g) setGate({ payload: g, name: rows.find((r) => r.id === id)?.name ?? "" });
        },
      },
    );
  }

  async function confirmLost() {
    if (!lostDrop || !lostReason.trim()) return;
    setLostPending(true);
    try {
      const res = await markLost({ id: lostDrop.id, lostReason: lostReason.trim() });
      if (!res.ok) {
        const g = parseApprovalGate(res.fieldErrors);
        if (g) {
          setGate({ payload: g, name: lostDrop.name });
          setLostDrop(null);
          return;
        }
        toast.error(res.error);
        return;
      }
      toast.success(t("actions.statusUpdated"));
      await qc.invalidateQueries({ queryKey: opportunityKeys.all });
      setLostDrop(null);
      setLostReason("");
    } finally {
      setLostPending(false);
    }
  }

  const columns: KanbanColumnDef[] = OPPORTUNITY_STAGES.map((s) => ({
    id: s,
    title: t(`status.opportunity.${s}`),
    tone: getStatusMeta("opportunity", s)?.tone,
  }));

  const filterDefs: FilterDef[] = [
    {
      key: "priority",
      label: t("common.priority"),
      options: PRIORITIES.map((p) => ({ value: p, label: t(`status.priority.${p}`) })),
    },
  ];

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        filters={filterDefs}
        actions={
          <>
            <ViewToggle />
            <Can do="opportunity.create">
              <Button render={<Link href="/opportunities/new" />}>
                <Plus className="size-4" />
                {t("common.create")}
              </Button>
            </Can>
          </>
        }
      />
      {isLoading ? (
        <div className="flex gap-3" aria-busy="true" aria-label={t("common.loading")}>
          {columns.map((c) => (
            <div key={c.id} className="flex w-72 shrink-0 flex-col gap-2">
              <div className="flex items-center gap-2 px-1">
                <span className="shimmer size-2 rounded-full" />
                <span className="shimmer h-3 w-24 rounded" />
              </div>
              <div className="bg-surface-sunken flex min-h-72 flex-col gap-2 rounded-lg p-2">
                <span className="shimmer h-20 rounded-md" />
                <span className="shimmer h-20 rounded-md" />
                <span className="shimmer h-20 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex flex-col items-center gap-3 rounded-lg border py-16 text-center"
        >
          <p className="text-destructive text-sm font-medium">{t("common.errorLoading")}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <KanbanBoard
          columns={columns}
          items={rows}
          getItemId={(o) => o.id}
          getItemColumn={(o) => o.stage}
          renderCard={(o) => <OpportunityCard opp={o} />}
          onMove={handleMove}
          renderColumnFooter={(_id, items) =>
            items.length ? (
              <div className="border-line-strong/60 flex items-center justify-between border-t pt-2">
                <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                  {t("common.value")}
                </span>
                <span className="text-foreground tabular text-xs font-semibold">
                  {fmt.money(items.reduce((sum, o) => sum + (o.estimatedValue ?? 0), 0))}
                </span>
              </div>
            ) : null
          }
        />
      )}

      <ApprovalGateDialog
        gate={gate?.payload ?? null}
        recordName={gate?.name ?? ""}
        onOpenChange={(o) => {
          if (!o) setGate(null);
        }}
      />

      <Dialog
        open={lostDrop !== null}
        onOpenChange={(o) => {
          if (!o) setLostDrop(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">{t("common.markLost")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="board-lost-reason">{t("common.lostReason")}</Label>
            <Textarea
              id="board-lost-reason"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder={t("common.whyLost")}
              rows={3}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setLostDrop(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={lostPending || !lostReason.trim()}
              onClick={confirmLost}
            >
              {lostPending ? t("common.saving") : t("common.markLost")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
