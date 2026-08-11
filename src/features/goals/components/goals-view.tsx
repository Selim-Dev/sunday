"use client";

import { useT } from "@/lib/i18n/provider";
import { useCan } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { Can } from "@/components/shared/can";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_PERIODS, type GoalPeriod } from "../constants";
import { parseAnchorParam, toAnchorParam } from "../period";
import { useGoals } from "../hooks/use-goals";
import { PeriodNav } from "./period-nav";
import { GoalCard } from "./goal-card";
import { GoalLeaderboard } from "./goal-leaderboard";
import { GoalFormDialog } from "./goal-form-dialog";

export function GoalsView() {
  const t = useT();
  const fmt = useFormat();
  const params = useTableParams();
  const canCreate = useCan("goal", "create");

  const periodTypeParam = params.filters.periodType ?? "";
  const periodType: GoalPeriod = (GOAL_PERIODS as readonly string[]).includes(periodTypeParam)
    ? (periodTypeParam as GoalPeriod)
    : "month";
  const anchor = parseAnchorParam(params.filters.date ?? null);

  const { data, isLoading, isError, refetch } = useGoals({
    periodType,
    date: toAnchorParam(anchor),
  });

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <PeriodNav
        periodType={periodType}
        anchor={anchor}
        onChangePeriodType={(p) => params.setFilter("periodType", p)}
        onChangeAnchor={(d) => params.setFilter("date", toAnchorParam(d))}
      />
      <Can do="goal.create">
        <GoalFormDialog defaultPeriodType={periodType} defaultAnchor={anchor} />
      </Can>
    </div>
  );

  if (isLoading) {
    // Keep the period controls interactive while the grid loads.
    return (
      <div className="space-y-4 p-6" aria-busy="true">
        {header}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="shimmer h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="shimmer h-44 rounded-xl" />
          ))}
        </div>
        <span className="sr-only">{t("common.loading")}</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        title={t("common.errorTitle")}
        description={t("common.errorLoading")}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4 p-6">
      {header}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("goals.summaryGoals")} value={fmt.number(data.summary.totalGoals)} />
        <StatCard
          label={t("goals.summaryAvgAttainment")}
          value={`${data.summary.avgAttainmentPct}%`}
          accent
        />
        <StatCard label={t("goals.summaryOnTrack")} value={fmt.number(data.summary.onTrack)} />
        <StatCard label={t("goals.summaryBehind")} value={fmt.number(data.summary.behind)} />
      </div>

      {data.rows.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.rows.map((g) => (
            <GoalCard key={g.id} goal={g} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={t("goals.emptyTitle")}
          description={canCreate ? t("goals.emptyDescription") : t("goals.emptyDescriptionOwn")}
          action={
            <Can do="goal.create">
              <GoalFormDialog
                triggerVariant="outline"
                defaultPeriodType={periodType}
                defaultAnchor={anchor}
              />
            </Can>
          }
        />
      )}

      {data.leaderboard.length > 0 && <GoalLeaderboard rows={data.leaderboard} />}
    </div>
  );
}
