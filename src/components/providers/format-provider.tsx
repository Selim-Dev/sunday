"use client";

import { createContext, useContext, useMemo } from "react";
import { useLocale } from "@/lib/i18n/provider";
import { dateFnsLocale } from "@/lib/date-locale";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatMoneyCompact,
  formatNumber,
  formatRelative,
  type DateInput,
} from "@/lib/format";
import type { Currency, DateFormat } from "@/config/org";

export type BoundFormat = {
  currency: Currency;
  money: (value: number | null | undefined) => string;
  moneyCompact: (value: number | null | undefined) => string;
  number: (value: number | null | undefined) => string;
  date: (value: DateInput) => string;
  dateTime: (value: DateInput) => string;
  relative: (value: DateInput) => string;
};

const FormatContext = createContext<BoundFormat | null>(null);

/** Supplies org-currency + active-locale-aware formatters to the client tree. */
export function FormatProvider({
  currency,
  dateFormat,
  children,
}: {
  currency: Currency;
  dateFormat: DateFormat;
  children: React.ReactNode;
}) {
  const appLocale = useLocale();

  const value = useMemo<BoundFormat>(() => {
    // Money/counts stay Latin-digit (en-US) so tabular-mono columns align in both
    // locales; only calendar dates + relative times localize (Arabic under `ar`).
    const dl = dateFnsLocale(appLocale);
    return {
      currency,
      money: (v) => formatMoney(v, { currency }),
      moneyCompact: (v) => formatMoneyCompact(v, { currency }),
      number: (v) => formatNumber(v),
      date: (v) => formatDate(v, { pattern: dateFormat, dateLocale: dl }),
      dateTime: (v) => formatDateTime(v, { pattern: dateFormat, dateLocale: dl }),
      relative: (v) => formatRelative(v, { dateLocale: dl }),
    };
  }, [appLocale, currency, dateFormat]);

  return <FormatContext.Provider value={value}>{children}</FormatContext.Provider>;
}

export function useFormat(): BoundFormat {
  const ctx = useContext(FormatContext);
  if (!ctx) throw new Error("useFormat must be used within a FormatProvider");
  return ctx;
}
