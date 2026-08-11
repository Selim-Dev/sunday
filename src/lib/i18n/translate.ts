import { en, type Dictionary } from "./dictionaries/en";

function lookup(obj: unknown, key: string): string | undefined {
  const value = key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[part];
    return undefined;
  }, obj);
  return typeof value === "string" ? value : undefined;
}

/** Resolve a dot-path key against the active dictionary, falling back to English, then the key itself. */
export function translate(dict: Dictionary, key: string): string {
  return lookup(dict, key) ?? lookup(en, key) ?? key;
}
