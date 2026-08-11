"use client";

import { createContext, useContext, useMemo } from "react";
import { getDir, type Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";
import { translate } from "./translate";

type I18nContextValue = {
  locale: Locale;
  dir: "ltr" | "rtl";
  dict: Dictionary;
  t: (key: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  const value = useMemo<I18nContextValue>(
    () => ({ locale, dir: getDir(locale), dict, t: (key) => translate(dict, key) }),
    [locale, dict],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within an I18nProvider");
  return ctx;
}

export const useT = () => useI18n().t;
export const useLocale = () => useI18n().locale;
export const useDir = () => useI18n().dir;
