"use client";

import { addDays, format, isSameMonth, isSameWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/lib/i18n/provider";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dateFnsLocale } from "@/features/goals/period";
import {
  CALENDAR_KINDS,
  type AgendaScope,
  type CalendarKind,
  type CalendarViewMode,
  type WeekStartsOn,
} from "../../constants";
import { shiftAnchor } from "../../lib/calendar-grid";

const KIND_LABEL_KEY: Record<CalendarKind, string> = {
  task: "calendar.kindTask",
  followUp: "calendar.kindFollowUp",
  opportunity: "calendar.kindOpportunity",
};

export function CalendarHeader({
  view,
  anchor,
  from,
  weekStartsOn,
  canTeam,
  scope,
  selectedKinds,
  onChangeView,
  onChangeAnchor,
  onChangeScope,
  onToggleKind,
}: {
  view: CalendarViewMode;
  anchor: Date;
  from: Date;
  weekStartsOn: WeekStartsOn;
  canTeam: boolean;
  scope: AgendaScope;
  selectedKinds: readonly CalendarKind[];
  onChangeView: (v: CalendarViewMode) => void;
  onChangeAnchor: (d: Date) => void;
  onChangeScope: (s: AgendaScope) => void;
  onToggleKind: (k: CalendarKind) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const dfl = dateFnsLocale(locale);

  const label =
    view === "month"
      ? format(anchor, "MMMM yyyy", { locale: dfl })
      : `${format(from, "d MMM", { locale: dfl })} – ${format(addDays(from, 6), "d MMM yyyy", { locale: dfl })}`;

  const inCurrentPeriod =
    view === "month"
      ? isSameMonth(anchor, new Date())
      : isSameWeek(anchor, new Date(), { weekStartsOn });

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Tabs value={view} onValueChange={(v) => onChangeView(v as CalendarViewMode)}>
        <TabsList>
          <TabsTrigger value="month">{t("calendar.viewMonth")}</TabsTrigger>
          <TabsTrigger value="week">{t("calendar.viewWeek")}</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("common.previous")}
          onClick={() => onChangeAnchor(shiftAnchor(view, anchor, -1))}
        >
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <span
          aria-live="polite"
          className="font-display min-w-36 text-center text-sm font-semibold"
        >
          {label}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("common.next")}
          onClick={() => onChangeAnchor(shiftAnchor(view, anchor, 1))}
        >
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
        {!inCurrentPeriod && (
          <Button variant="ghost" size="sm" onClick={() => onChangeAnchor(new Date())}>
            {t("calendar.today")}
          </Button>
        )}
      </div>
      <div className="ms-auto flex flex-wrap items-center gap-x-4 gap-y-2">
        {canTeam && (
          <Tabs value={scope} onValueChange={(v) => onChangeScope(v as AgendaScope)}>
            <TabsList>
              <TabsTrigger value="me">{t("myWork.scopeMe")}</TabsTrigger>
              <TabsTrigger value="team">{t("myWork.scopeTeam")}</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <div className="flex items-center gap-1.5">
          {CALENDAR_KINDS.map((kind) => {
            const selected = selectedKinds.includes(kind);
            return (
              <Button
                key={kind}
                size="xs"
                variant="outline"
                aria-pressed={selected}
                onClick={() => onToggleKind(kind)}
                className={cn(selected && "bg-selected text-amber-ink border-accent/50")}
              >
                {t(KIND_LABEL_KEY[kind])}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
