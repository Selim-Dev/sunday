"use client";

import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/provider";
import { useFormat } from "@/components/providers/format-provider";
import { initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import type { LeaderboardRow } from "../types";

export function GoalLeaderboard({ rows }: { rows: LeaderboardRow[] }) {
  const t = useT();
  const fmt = useFormat();
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Trophy className="text-muted-foreground size-4" strokeWidth={1.75} />
          <h3 className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {t("goals.leaderboard")}
          </h3>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableCaption className="sr-only">{t("goals.leaderboard")}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <span aria-hidden>#</span>
                <span className="sr-only">{t("goals.rank")}</span>
              </TableHead>
              <TableHead>{t("goals.user")}</TableHead>
              <TableHead>{t("goals.metricLabel")}</TableHead>
              <TableHead className="text-end">{t("goals.target")}</TableHead>
              <TableHead className="text-end">{t("goals.actual")}</TableHead>
              <TableHead className="text-end">{t("goals.attainment")}</TableHead>
              <TableHead>{t("goals.pace")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => {
              const fmtValue = r.metric === "revenueWon" ? fmt.money : fmt.number;
              return (
                <TableRow key={`${r.userId}-${r.metric}-${i}`}>
                  <TableCell
                    className={cn("tabular", i < 3 && "text-amber-ink font-semibold")}
                  >
                    {i + 1}
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <Avatar size="sm">
                        <AvatarFallback>{initials(r.name)}</AvatarFallback>
                      </Avatar>
                      <span className="truncate text-sm font-medium">{r.name}</span>
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {t(`goals.metric.${r.metric}`)}
                  </TableCell>
                  <TableCell className="tabular text-end font-mono">{fmtValue(r.target)}</TableCell>
                  <TableCell className="tabular text-end font-mono">{fmtValue(r.actual)}</TableCell>
                  <TableCell className="tabular text-end font-mono font-medium">
                    {r.attainmentPct}%
                  </TableCell>
                  <TableCell>
                    <StatusBadge entity="goal" value={r.pace} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
