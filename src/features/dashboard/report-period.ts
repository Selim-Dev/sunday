import { differenceInCalendarDays, endOfDay, isValid, startOfDay, subDays } from "date-fns";
import { resolvePeriod, shiftAnchor } from "@/features/goals/period";

/**
 * Report window selection — shared by the /reports RSC page and the client
 * toolbar (NO "server-only": both sides import it). The URL is the source of
 * truth: ?period=month|quarter|year|all or ?period=custom&from=&to=.
 */
export const REPORT_PERIODS = ["month", "quarter", "year", "all", "custom"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export type ReportWindowInput =
  | { period: Exclude<ReportPeriod, "custom"> }
  | { period: "custom"; from: string; to: string };

export const DEFAULT_REPORT_PERIOD: Exclude<ReportPeriod, "custom"> = "quarter";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDay(v: string | undefined): Date | null {
  if (!v || !DATE_RE.test(v)) return null;
  const d = new Date(`${v}T00:00:00`);
  return isValid(d) ? d : null;
}

/** Whitelist-parse search params; anything malformed falls back to the default period. */
export function parseReportWindow(sp: {
  period?: string;
  from?: string;
  to?: string;
}): ReportWindowInput {
  const period = (REPORT_PERIODS as readonly string[]).includes(sp.period ?? "")
    ? (sp.period as ReportPeriod)
    : DEFAULT_REPORT_PERIOD;
  if (period !== "custom") return { period };
  const from = parseIsoDay(sp.from);
  const to = parseIsoDay(sp.to);
  if (!from || !to || from > to) return { period: DEFAULT_REPORT_PERIOD };
  return { period: "custom", from: sp.from!, to: sp.to! };
}

/** Stable key for Suspense remounts / React keys — one distinct key per window. */
export function windowKey(win: ReportWindowInput): string {
  return win.period === "custom" ? `custom:${win.from}:${win.to}` : win.period;
}

export type ResolvedWindow = {
  start: Date;
  end: Date;
  /** The immediately preceding window of equal length (for KPI deltas). */
  prevStart: Date;
  prevEnd: Date;
};

/** Resolve a window input to concrete bounds; null means unbounded ("all"). */
export function resolveReportWindow(
  win: ReportWindowInput,
  now: Date = new Date(),
): ResolvedWindow | null {
  if (win.period === "all") return null;
  if (win.period === "custom") {
    const start = startOfDay(new Date(`${win.from}T00:00:00`));
    const end = endOfDay(new Date(`${win.to}T00:00:00`));
    const days = differenceInCalendarDays(end, start) + 1;
    return {
      start,
      end,
      prevStart: startOfDay(subDays(start, days)),
      prevEnd: endOfDay(subDays(start, 1)),
    };
  }
  const { periodStart, periodEnd } = resolvePeriod(win.period, now);
  const prev = resolvePeriod(win.period, shiftAnchor(win.period, now, -1));
  return {
    start: periodStart,
    end: periodEnd,
    prevStart: prev.periodStart,
    prevEnd: prev.periodEnd,
  };
}
