"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GOAL_PERIODS, type GoalPeriod } from "../constants";
import { dateFnsLocale, isCurrentPeriod, periodLabel, shiftAnchor } from "../period";

export function PeriodNav({
  periodType,
  anchor,
  onChangePeriodType,
  onChangeAnchor,
}: {
  periodType: GoalPeriod;
  anchor: Date;
  onChangePeriodType: (p: GoalPeriod) => void;
  onChangeAnchor: (d: Date) => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tabs value={periodType} onValueChange={(v) => onChangePeriodType(v as GoalPeriod)}>
        <TabsList>
          {GOAL_PERIODS.map((p) => (
            <TabsTrigger key={p} value={p}>
              {t(`goals.period.${p}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("common.previous")}
          onClick={() => onChangeAnchor(shiftAnchor(periodType, anchor, -1))}
        >
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <span
          aria-live="polite"
          className="font-display min-w-28 text-center text-sm font-semibold"
        >
          {periodLabel(periodType, anchor, dateFnsLocale(locale))}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("common.next")}
          onClick={() => onChangeAnchor(shiftAnchor(periodType, anchor, 1))}
        >
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
      {!isCurrentPeriod(periodType, anchor) && (
        <Button variant="ghost" size="sm" onClick={() => onChangeAnchor(new Date())}>
          {t("goals.currentPeriod")}
        </Button>
      )}
    </div>
  );
}
