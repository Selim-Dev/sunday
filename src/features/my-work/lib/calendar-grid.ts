import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  set,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { dateFnsLocale } from "@/features/goals/period";
import type { CalendarViewMode, WeekStartsOn } from "../constants";
import type { AgendaItemDTO } from "../types";

/** Sunday for both EN and AR (date-fns default = 0; arSA = 0), derived so it self-adjusts. */
export const weekStartsFor = (appLocale: string): WeekStartsOn =>
  dateFnsLocale(appLocale)?.options?.weekStartsOn ?? 0;

export function gridRange(
  view: CalendarViewMode,
  anchor: Date,
  weekStartsOn: WeekStartsOn,
): { from: Date; to: Date; days: Date[] } {
  if (view === "week") {
    const from = startOfWeek(anchor, { weekStartsOn });
    return {
      from,
      to: endOfWeek(anchor, { weekStartsOn }),
      days: eachDayOfInterval({ start: from, end: addDays(from, 6) }),
    };
  }
  // Month: fixed 6 rows = 42 days, stable across months.
  const from = startOfWeek(startOfMonth(anchor), { weekStartsOn });
  return {
    from,
    to: addDays(from, 41),
    days: eachDayOfInterval({ start: from, end: addDays(from, 41) }),
  };
}

export const dayKey = (d: Date): string => format(d, "yyyy-MM-dd");

export const shiftAnchor = (view: CalendarViewMode, anchor: Date, dir: 1 | -1): Date =>
  view === "week" ? addWeeks(anchor, dir) : addMonths(anchor, dir);

/** New date = target day + the item's original time-of-day (no surprise time shifts). */
export function rescheduleIso(item: AgendaItemDTO, day: Date): string {
  const prev = item.date ? new Date(item.date) : new Date();
  return set(day, {
    hours: prev.getHours(),
    minutes: prev.getMinutes(),
    seconds: prev.getSeconds(),
  }).toISOString();
}
