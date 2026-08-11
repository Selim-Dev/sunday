"use client";

import { useState } from "react";
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { MoreHorizontal, Pencil, Trash2, Users } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import { useCan } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { StatusBadge } from "@/components/shared/status-badge";
import { getStatusMeta, TONE_DOT } from "@/config/status";
import type { GoalAttainmentDTO } from "../types";
import { useDeleteGoal } from "../hooks/use-goals";
import { GoalFormDialog } from "./goal-form-dialog";

export function GoalCard({ goal }: { goal: GoalAttainmentDTO }) {
  const t = useT();
  const fmt = useFormat();
  const canEdit = useCan("goal", "edit");
  const canDelete = useCan("goal", "delete");
  const del = useDeleteGoal();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const fmtValue = goal.metric === "revenueWon" ? fmt.moneyCompact : fmt.number;
  const metricLabel = t(`goals.metric.${goal.metric}`);
  const showMenu = goal.canManage && (canEdit || canDelete);
  // Derive the bar fill from the pace's status tone so it matches the pace badge
  // (achieved → midnight fill, ahead → success — visually distinct).
  const paceTone = getStatusMeta("goal", goal.pace)?.tone;
  const paceBar = paceTone ? TONE_DOT[paceTone] : "bg-muted-foreground";

  return (
    <Card>
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-center gap-2">
          <Avatar size="sm">
            <AvatarFallback>{initials(goal.owner?.name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {goal.owner?.name ?? "—"}
          </span>
          {goal.scope === "team" && (
            <>
              <Badge variant="outline">
                <Users />
                {t("goals.teamGoal")}
              </Badge>
              <span className="text-muted-foreground text-xs whitespace-nowrap">
                {t("goals.members").replace("{n}", String(goal.memberCount ?? 0))}
              </span>
            </>
          )}
          {showMenu && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" aria-label={t("common.actions")} />}
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canEdit && (
                  <DropdownMenuItem onClick={() => setEditOpen(true)}>
                    <Pencil />
                    {t("goals.editGoal")}
                  </DropdownMenuItem>
                )}
                {canDelete && (
                  <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
                    <Trash2 />
                    {t("goals.deleteGoal")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {metricLabel}
          </span>
          <span className="text-muted-foreground text-xs whitespace-nowrap">
            {fmt.date(goal.periodStart)} – {fmt.date(goal.periodEnd)}
          </span>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="tabular font-mono text-2xl font-semibold">
              {fmtValue(goal.actual)}
            </span>
            <span className="text-muted-foreground text-sm">/ {fmtValue(goal.target)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="tabular font-mono text-sm">{goal.attainmentPct}%</span>
            <StatusBadge entity="goal" value={goal.pace} />
          </div>
        </div>

        {/* Base-UI Root directly: the ui `Progress` wrapper always appends its own track. */}
        <ProgressPrimitive.Root
          value={Math.min(100, goal.attainmentPct)}
          aria-label={`${metricLabel} ${goal.attainmentPct}%`}
        >
          <ProgressTrack className="relative h-2">
            <ProgressIndicator className={paceBar} />
            {/* Elapsed-time hairline marker; insetInlineStart keeps it RTL-correct. */}
            <span
              aria-hidden
              className="bg-foreground/40 absolute top-0 h-full w-px"
              style={{ insetInlineStart: `${goal.elapsedPct}%` }}
            />
          </ProgressTrack>
        </ProgressPrimitive.Root>

        <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <span>
            {t("goals.remaining")}: <span className="tabular">{fmtValue(goal.remaining)}</span>
          </span>
          <span>
            {t("goals.perDayNeeded")}:{" "}
            <span className="tabular">
              {goal.metric === "revenueWon"
                ? fmt.moneyCompact(goal.runRateNeeded)
                : fmt.number(goal.runRateNeeded)}
            </span>
          </span>
          <span className="tabular">
            {t("goals.daysLeft").replace("{n}", fmt.number(goal.daysLeft))}
          </span>
        </div>
      </CardContent>

      {canEdit && goal.canManage && (
        // Keyed by updatedAt so the dialog's local state re-initializes after a save.
        <GoalFormDialog key={goal.updatedAt} goal={goal} open={editOpen} onOpenChange={setEditOpen} />
      )}
      {canDelete && goal.canManage && (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("goals.deleteGoal")}</AlertDialogTitle>
              <AlertDialogDescription>{t("goals.deleteConfirm")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  del.mutate({ id: goal.id });
                  setDeleteOpen(false);
                }}
              >
                {t("common.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Card>
  );
}
