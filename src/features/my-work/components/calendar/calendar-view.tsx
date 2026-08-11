"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/lib/i18n/provider";
import { scopeFor } from "@/lib/rbac";
import { useSessionUser } from "@/components/providers/session-provider";
import { useFormat } from "@/components/providers/format-provider";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dateFnsLocale, parseAnchorParam, toAnchorParam } from "@/features/goals/period";
import {
  CALENDAR_KINDS,
  CALENDAR_VIEWS,
  type AgendaScope,
  type CalendarKind,
  type CalendarViewMode,
} from "../../constants";
import type { AgendaItemDTO } from "../../types";
import { calendarKeys, useCalendar, useRescheduleAgendaItem } from "../../hooks/use-calendar";
import { dayKey, gridRange, rescheduleIso, weekStartsFor } from "../../lib/calendar-grid";
import { CalendarHeader } from "./calendar-header";
import { CalendarMonthGrid } from "./calendar-month-grid";
import { CalendarWeekGrid } from "./calendar-week-grid";
import { EventChip } from "./event-chip";

export function CalendarView() {
  const t = useT();
  const fmt = useFormat();
  const locale = useLocale();
  const params = useTableParams();
  const user = useSessionUser();

  const canTeam = scopeFor(user.permissions, "task") !== "own";
  const scope: AgendaScope = canTeam && params.filters.scope === "team" ? "team" : "me";
  const view: CalendarViewMode = (CALENDAR_VIEWS as readonly string[]).includes(
    params.filters.view ?? "",
  )
    ? (params.filters.view as CalendarViewMode)
    : "month";
  const weekStartsOn = weekStartsFor(locale);
  const anchor = parseAnchorParam(params.filters.date ?? null);
  const { from, to, days } = gridRange(view, anchor, weekStartsOn);

  const selectedKinds = useMemo<CalendarKind[]>(() => {
    const csv = params.filters.kinds;
    if (!csv) return [...CALENDAR_KINDS];
    const picked = CALENDAR_KINDS.filter((k) => csv.split(",").includes(k));
    return picked.length ? picked : [...CALENDAR_KINDS];
  }, [params.filters.kinds]);

  const queryParams = {
    from: toAnchorParam(from),
    to: toAnchorParam(to),
    scope,
    kinds: selectedKinds.join(","),
  };
  const { data, isLoading, isError, refetch } = useCalendar(queryParams);
  const reschedule = useRescheduleAgendaItem(calendarKeys.range(queryParams));

  const dayMap = useMemo(() => {
    const map = new Map<string, AgendaItemDTO[]>();
    for (const item of data?.items ?? []) {
      if (!item.date) continue;
      const key = dayKey(new Date(item.date));
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [data]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const activeItem = activeKey ? data?.items.find((i) => i.key === activeKey) : undefined;

  const dayLabel = (id: unknown) => {
    const key = String(id ?? "");
    return key.startsWith("day:") ? fmt.date(`${key.slice(4)}T00:00:00`) : "";
  };

  // SR announcements composed from existing keys + day labels (kanban precedent).
  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      const item = data?.items.find((i) => i.key === String(active.id));
      return `${t("common.board")}: ${item?.date ? fmt.date(item.date) : ""}`;
    },
    onDragOver: ({ over }) => (over ? `${t("common.board")}: ${dayLabel(over.id)}` : ""),
    onDragEnd: ({ over }) =>
      over ? `${t("actions.updated")} — ${dayLabel(over.id)}` : t("common.cancel"),
    onDragCancel: () => t("common.cancel"),
  };

  function onDragStart(e: DragStartEvent) {
    setActiveKey(String(e.active.id));
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveKey(null);
    const overId = e.over ? String(e.over.id) : null;
    if (!overId?.startsWith("day:")) return;
    const item = data?.items.find((i) => i.key === String(e.active.id));
    if (!item) return;
    const target = overId.slice(4);
    if (item.date && dayKey(new Date(item.date)) === target) return;
    reschedule.mutate({ item, dateIso: rescheduleIso(item, new Date(`${target}T00:00:00`)) });
  }

  const onReschedule = (item: AgendaItemDTO, dateIso: string) =>
    reschedule.mutate({ item, dateIso });

  function toggleKind(kind: CalendarKind) {
    const next = selectedKinds.includes(kind)
      ? selectedKinds.filter((k) => k !== kind)
      : [...selectedKinds, kind];
    if (next.length === 0 || next.length === CALENDAR_KINDS.length) {
      params.setFilter("kinds", null);
    } else {
      params.setFilter("kinds", CALENDAR_KINDS.filter((k) => next.includes(k)).join(","));
    }
  }

  return (
    <div className="space-y-4 p-6">
      <CalendarHeader
        view={view}
        anchor={anchor}
        from={from}
        weekStartsOn={weekStartsOn}
        canTeam={canTeam}
        scope={scope}
        selectedKinds={selectedKinds}
        onChangeView={(v) => params.setFilter("view", v === "month" ? null : v)}
        onChangeAnchor={(d) => params.setFilter("date", toAnchorParam(d))}
        onChangeScope={(s) => params.setFilter("scope", s === "team" ? "team" : null)}
        onToggleKind={toggleKind}
      />

      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={i} className="shimmer h-6 rounded-md" />
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: view === "month" ? 42 : 7 }, (_, i) => (
              <Skeleton
                key={i}
                className={view === "month" ? "shimmer h-24 rounded-md" : "shimmer h-[60vh] rounded-md"}
              />
            ))}
          </div>
          <span className="sr-only">{t("common.loading")}</span>
        </div>
      ) : isError || !data ? (
        <EmptyState
          title={t("common.errorTitle")}
          description={t("common.errorLoading")}
          action={
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t("common.retry")}
            </Button>
          }
        />
      ) : (
        <>
          {/* sm+ : interactive month/week grid (drag to reschedule). */}
          <div className="hidden sm:block">
            <DndContext
              sensors={sensors}
              accessibility={{ announcements }}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDragCancel={() => setActiveKey(null)}
            >
              {view === "month" ? (
                <CalendarMonthGrid
                  days={days}
                  anchor={anchor}
                  dayMap={dayMap}
                  onReschedule={onReschedule}
                />
              ) : (
                <CalendarWeekGrid days={days} dayMap={dayMap} onReschedule={onReschedule} />
              )}
              <DragOverlay>
                {activeItem ? (
                  <div className="scale-[1.03] rotate-1 cursor-grabbing shadow-xl motion-reduce:scale-100 motion-reduce:rotate-0">
                    <EventChip item={activeItem} ghost />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>
          {/* Below sm : the 7-col grid is unusable, so fall back to a day-grouped agenda. */}
          <div className="sm:hidden">
            <MobileAgenda days={days} dayMap={dayMap} onReschedule={onReschedule} />
          </div>
        </>
      )}
    </div>
  );
}

/** Narrow-screen fallback: the current period's items grouped by day as a single column. */
function MobileAgenda({
  days,
  dayMap,
  onReschedule,
}: {
  days: Date[];
  dayMap: Map<string, AgendaItemDTO[]>;
  onReschedule: (item: AgendaItemDTO, dateIso: string) => void;
}) {
  const t = useT();
  const fmt = useFormat();
  const locale = useLocale();
  const dfl = dateFnsLocale(locale);
  const todayKey = dayKey(new Date());
  const groups = days
    .map((day) => ({ day, key: dayKey(day), items: dayMap.get(dayKey(day)) ?? [] }))
    .filter((g) => g.items.length > 0);

  if (groups.length === 0) {
    return <EmptyState title={t("myWork.emptyTitle")} description={t("myWork.emptyDescription")} />;
  }

  return (
    <div className="border-border divide-border bg-card divide-y overflow-hidden rounded-xl border">
      {groups.map(({ day, key, items }) => (
        <div key={key} className="space-y-1.5 p-3">
          <div className="flex items-baseline gap-2">
            <span
              className={cn("text-sm font-semibold", key === todayKey ? "text-accent" : "text-foreground")}
            >
              {format(day, "EEE", { locale: dfl })}
            </span>
            <span className="text-muted-foreground text-xs">{fmt.date(day)}</span>
          </div>
          <div className="flex flex-col gap-1">
            {items.map((item) => (
              <EventChip key={item.key} item={item} onReschedule={onReschedule} dragDisabled />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
