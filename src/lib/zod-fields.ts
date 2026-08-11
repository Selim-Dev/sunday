import { z } from "zod";

/**
 * React Hook Form number inputs emit `""` when blank. `z.coerce.number()` then
 * turns `""` into `0` — silently persisting 0 for optional fields and slipping
 * past the "required" check for required ones. These helpers normalize a blank
 * input to `undefined` before coercion, so 0 is only ever a deliberate value.
 */
const blankToUndefined = (v: unknown): unknown =>
  v === "" || v === null || v === undefined ? undefined : v;

/** Optional numeric field: a blank input is omitted (`undefined`), never coerced to 0. */
export function optionalNumber(build: (n: z.ZodNumber) => z.ZodNumber = (n) => n) {
  return z.preprocess(blankToUndefined, build(z.coerce.number()).optional());
}

/** Required numeric field: a blank input fails with `message` instead of coercing to 0. */
export function requiredNumber(message: string, build: (n: z.ZodNumber) => z.ZodNumber = (n) => n) {
  return z.preprocess(blankToUndefined, build(z.coerce.number({ error: message })));
}
