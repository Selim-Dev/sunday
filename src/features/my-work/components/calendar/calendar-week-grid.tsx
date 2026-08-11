"use client";

import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/provider";
import { dateFnsLocale } from "@/features/goals/period";
import type { AgendaItemDTO } from "../../types";
import { dayKey } from "../../lib/calendar-grid";
import { CalendarDayCell } from "./calendar-day-cell";

export function CalendarWeekGrid({
  days,
  dayMap,
  onReschedule,
}: {
  days: Date[];
  dayMap: Map<string, AgendaItemDTO[]>;
  onReschedule: (item: AgendaItemDTO, dateIso: string) => void;
}) {
  const locale = useLocale();
  const dfl = dateFnsLocale(locale);

  return (
    <div className="border-border bg-card overflow-hidden rounded-xl border">
      <div className="border-border bg-surface-sunken grid grid-cols-7 border-b">
        {days.map((d) => (
          <div
            key={dayKey(d)}
            className="text-muted-foreground px-2 py-1.5 text-center text-[11px] font-semibold tracking-wide uppercase"
          >
            {format(d, "EEE", { locale: dfl })}
          </div>
        ))}
      </div>
      <div className="grid min-h-[60vh] grid-cols-7">
        {days.map((day, i) => (
          <CalendarDayCell
            key={dayKey(day)}
            day={day}
            items={dayMap.get(dayKey(day)) ?? []}
            maxChips={Number.POSITIVE_INFINITY}
            scrollable
            onReschedule={onReschedule}
            className={cn(i !== 0 && "border-s")}
          />
        ))}
      </div>
    </div>
  );
}
