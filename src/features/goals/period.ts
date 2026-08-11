import {
  addMonths,
  addQuarters,
  addYears,
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  getQuarter,
  isValid,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from "date-fns";
import { arSA } from "date-fns/locale";
import type { Locale } from "date-fns";
import type { GoalPeriod } from "./constants";

/** date-fns locale for the app locale — month names must render in Arabic under AR. */
export function dateFnsLocale(appLocale: string): Locale | undefined {
  return appLocale === "ar" ? arSA : undefined;
}

/** Snap an anchor date to the bounds of its month / quarter / year. */
export function resolvePeriod(
  periodType: GoalPeriod,
  anchor: Date,
): { periodStart: Date; periodEnd: Date } {
  if (periodType === "quarter") {
    return { periodStart: startOfQuarter(anchor), periodEnd: endOfQuarter(anchor) };
  }
  if (periodType === "year") {
    return { periodStart: startOfYear(anchor), periodEnd: endOfYear(anchor) };
  }
  return { periodStart: startOfMonth(anchor), periodEnd: endOfMonth(anchor) };
}

export function shiftAnchor(periodType: GoalPeriod, anchor: Date, dir: 1 | -1): Date {
  if (periodType === "quarter") return addQuarters(anchor, dir);
  if (periodType === "year") return addYears(anchor, dir);
  return addMonths(anchor, dir);
}

export function periodLabel(periodType: GoalPeriod, anchor: Date, locale?: Locale): string {
  if (periodType === "quarter") return `Q${getQuarter(anchor)} ${format(anchor, "yyyy", { locale })}`;
  if (periodType === "year") return format(anchor, "yyyy", { locale });
  return format(anchor, "MMMM yyyy", { locale });
}

export function isCurrentPeriod(periodType: GoalPeriod, anchor: Date, now = new Date()): boolean {
  return (
    +resolvePeriod(periodType, anchor).periodStart === +resolvePeriod(periodType, now).periodStart
  );
}

export const toAnchorParam = (d: Date): string => format(d, "yyyy-MM-dd");

export function parseAnchorParam(v: string | null): Date {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date();
  // Shape-valid but calendar-invalid values (2026-99-99) yield an Invalid Date
  // that would throw inside date-fns format() — fall back to today instead.
  const d = new Date(`${v}T00:00:00`);
  return isValid(d) ? d : new Date();
}
