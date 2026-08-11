import { arSA } from "date-fns/locale";
import type { Locale as DateFnsLocale } from "date-fns";

/** Map the app locale to a date-fns locale (English is the library default → undefined). */
export function dateFnsLocale(appLocale: string): DateFnsLocale | undefined {
  return appLocale === "ar" ? arSA : undefined;
}

/** The Intl BCP-47 tag for currency/number formatting per app locale. */
export function intlLocale(appLocale: string): string {
  return appLocale === "ar" ? "ar" : "en-US";
}
