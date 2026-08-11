/**
 * Client-safe organization-profile config: currency, timezone, date format and
 * fiscal year. Persisted in the `org.profile` Setting doc and read per-request.
 * Kept dependency-free so both the server reader and the client FormatProvider
 * can import it.
 */

/** Supported display currencies (ISO 4217). Money is stored as a plain number and
 *  rendered in the org currency — this pass is single-currency-per-org (no FX). */
export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "SAR",
  "AED",
  "EGP",
  "QAR",
  "KWD",
  "BHD",
  "OMR",
  "JOD",
  "JPY",
  "CNY",
  "INR",
  "CAD",
  "AUD",
] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Currencies with no minor units — formatters must not show fraction digits. */
export const ZERO_DECIMAL_CURRENCIES = new Set<string>(["JPY"]);

/** Curated IANA timezones (enough coverage for a multinational; extend freely). */
export const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Africa/Cairo",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Qatar",
  "Asia/Kuwait",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Australia/Sydney",
] as const;
export type Timezone = (typeof TIMEZONES)[number];

/** date-fns display patterns offered in Organization settings. */
export const DATE_FORMATS = ["dd MMM yyyy", "MMM dd, yyyy", "yyyy-MM-dd", "dd/MM/yyyy"] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

export type OrgProfile = {
  name: string;
  currency: Currency;
  timezone: Timezone;
  dateFormat: DateFormat;
  /** 1–12; the calendar month the fiscal year starts (1 = January). */
  fiscalYearStartMonth: number;
  /** Business hours as 24h integers, for SLA/agenda context. */
  businessHoursStart: number;
  businessHoursEnd: number;
};

export const DEFAULT_ORG_PROFILE: OrgProfile = {
  name: "Sunnyday Workspace",
  currency: "USD",
  timezone: "UTC",
  dateFormat: "dd MMM yyyy",
  fiscalYearStartMonth: 1,
  businessHoursStart: 9,
  businessHoursEnd: 17,
};
