import type { Locale } from "../config";
import { en, type Dictionary } from "./en";
import { ar } from "./ar";

export const dictionaries: Record<Locale, Dictionary> = { en, ar };
export type { Dictionary };
