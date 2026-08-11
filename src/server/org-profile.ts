import "server-only";
import { cache } from "react";
import { connectDb } from "@/lib/db";
import { Setting } from "@/features/admin/model/setting.model";
import {
  CURRENCIES,
  DATE_FORMATS,
  DEFAULT_ORG_PROFILE,
  TIMEZONES,
  type Currency,
  type DateFormat,
  type OrgProfile,
  type Timezone,
} from "@/config/org";

export const ORG_PROFILE_KEY = "org.profile";

function oneOf<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  return typeof value === "string" && (list as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function clampMonth(value: unknown): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : DEFAULT_ORG_PROFILE.fiscalYearStartMonth;
}

function clampHour(value: unknown, fallback: number, { min = 0, max = 23 } = {}): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

/**
 * Request-scoped read of the organization profile. Edits apply on the next
 * request (same model as the RBAC/label-override settings). Every field is
 * validated against its whitelist so a malformed doc can never break rendering.
 */
export const getOrgProfile = cache(async (): Promise<OrgProfile> => {
  await connectDb();
  const doc = await Setting.findOne({ key: ORG_PROFILE_KEY }).lean();
  const v = (doc?.value ?? {}) as Partial<OrgProfile>;
  // Mirror the admin schema's bounds (start 0–23, end 1–24) so a malformed doc is
  // normalized identically on read and on save.
  let businessHoursStart = clampHour(v.businessHoursStart, DEFAULT_ORG_PROFILE.businessHoursStart);
  let businessHoursEnd = clampHour(v.businessHoursEnd, DEFAULT_ORG_PROFILE.businessHoursEnd, {
    min: 1,
    max: 24,
  });
  // The schema also enforces end > start; an inverted stored window falls back to
  // the (coherent) defaults rather than surfacing a zero/negative business day.
  if (businessHoursEnd <= businessHoursStart) {
    businessHoursStart = DEFAULT_ORG_PROFILE.businessHoursStart;
    businessHoursEnd = DEFAULT_ORG_PROFILE.businessHoursEnd;
  }
  return {
    name: typeof v.name === "string" && v.name.trim() ? v.name.trim() : DEFAULT_ORG_PROFILE.name,
    currency: oneOf<Currency>(CURRENCIES, v.currency, DEFAULT_ORG_PROFILE.currency),
    timezone: oneOf<Timezone>(TIMEZONES, v.timezone, DEFAULT_ORG_PROFILE.timezone),
    dateFormat: oneOf<DateFormat>(DATE_FORMATS, v.dateFormat, DEFAULT_ORG_PROFILE.dateFormat),
    fiscalYearStartMonth: clampMonth(v.fiscalYearStartMonth),
    businessHoursStart,
    businessHoursEnd,
  };
});
