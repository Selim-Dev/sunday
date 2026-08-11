import { format, formatDistanceToNow, isPast, isToday, type Locale } from "date-fns";

export type DateInput = Date | string | number | null | undefined;

/**
 * Formatting options threaded from the org profile + active locale. Every helper
 * accepts them explicitly (low-level, importable anywhere); UI components consume
 * the pre-bound `useFormat()` hook and server code the async `getFormat()` helper.
 */
export type MoneyOptions = { currency?: string; locale?: string };
export type DateOptions = { pattern?: string; dateLocale?: Locale };

const DEFAULT_CURRENCY = "USD";
const DEFAULT_LOCALE = "en-US";
const DEFAULT_DATE_PATTERN = "dd MMM yyyy";

function toDate(value: DateInput): Date | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: DateInput, opts: DateOptions = {}): string {
  const d = toDate(value);
  return d
    ? format(d, opts.pattern ?? DEFAULT_DATE_PATTERN, { locale: opts.dateLocale })
    : "—";
}

export function formatDateTime(value: DateInput, opts: DateOptions = {}): string {
  const d = toDate(value);
  return d
    ? format(d, `${opts.pattern ?? DEFAULT_DATE_PATTERN} · HH:mm`, { locale: opts.dateLocale })
    : "—";
}

export function formatRelative(value: DateInput, opts: DateOptions = {}): string {
  const d = toDate(value);
  return d ? formatDistanceToNow(d, { addSuffix: true, locale: opts.dateLocale }) : "—";
}

/** Pipeline / estimated value in the org currency — grouped, whole units (CRM
 *  amounts carry no cents). */
export function formatMoney(value: number | null | undefined, opts: MoneyOptions = {}): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(opts.locale ?? DEFAULT_LOCALE, {
    style: "currency",
    currency: opts.currency ?? DEFAULT_CURRENCY,
    maximumFractionDigits: 0,
  }).format(value);
}

/** Compact money for stat cards (e.g. $1.2M). */
export function formatMoneyCompact(
  value: number | null | undefined,
  opts: MoneyOptions = {},
): string {
  if (value == null || Number.isNaN(value)) return "—";
  const currency = opts.currency ?? DEFAULT_CURRENCY;
  return new Intl.NumberFormat(opts.locale ?? DEFAULT_LOCALE, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatNumber(value: number | null | undefined, locale?: string): string {
  if (value == null || Number.isNaN(value)) return "0";
  return new Intl.NumberFormat(locale ?? DEFAULT_LOCALE).format(value);
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${Math.round(value)}%`;
}

/** A follow-up / close date is overdue when it's in the past and the record isn't closed. */
export function isOverdue(value: DateInput, closed = false): boolean {
  const d = toDate(value);
  return !closed && d != null && isPast(d) && !isToday(d);
}

export function isDueToday(value: DateInput): boolean {
  const d = toDate(value);
  return d != null && isToday(d);
}

export function initials(name: string | undefined | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
