import "server-only";
import { getLocale } from "@/lib/i18n";
import { dateFnsLocale } from "@/lib/date-locale";
import { getOrgProfile } from "@/server/org-profile";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatRelative,
  type DateInput,
} from "@/lib/format";

export type ServerFormat = {
  currency: string;
  money: (value: number | null | undefined) => string;
  moneyCompact: (value: number | null | undefined) => string;
  number: (value: number | null | undefined) => string;
  date: (value: DateInput) => string;
  dateTime: (value: DateInput) => string;
  relative: (value: DateInput) => string;
};

/**
 * Org-currency + active-locale-aware formatters for RSC and email templates.
 * Mirrors the client `useFormat()` hook so server- and client-rendered money/dates
 * always agree.
 */
export async function getFormat(): Promise<ServerFormat> {
  const [org, appLocale] = await Promise.all([getOrgProfile(), getLocale()]);
  // Money/counts stay Latin-digit for tabular-mono alignment; dates localize.
  const dl = dateFnsLocale(appLocale);
  const { currency, dateFormat } = org;
  return {
    currency,
    money: (v) => formatMoney(v, { currency }),
    moneyCompact: (v) => formatMoneyCompact(v, { currency }),
    number: (v) => formatNumber(v),
    date: (v) => formatDate(v, { pattern: dateFormat, dateLocale: dl }),
    dateTime: (v) => formatDateTime(v, { pattern: dateFormat, dateLocale: dl }),
    relative: (v) => formatRelative(v, { dateLocale: dl }),
  };
}
