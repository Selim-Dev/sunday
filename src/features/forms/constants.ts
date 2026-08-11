// Client-safe constants for web-to-lead forms (imported by zod schemas, the
// Mongoose model, and both the admin builder and the public form).

/** Lead fields a form may expose to anonymous visitors — nothing else is writable. */
export const FORM_FIELD_KEYS = [
  "name",
  "companyName",
  "contactPerson",
  "email",
  "mobile",
  "jobTitle",
  "city",
  "country",
  "industry",
  "estimatedValue",
  "expectedRequirement",
] as const;
export type FormFieldKey = (typeof FORM_FIELD_KEYS)[number];

export const LEAD_FORM_SLUG_REGEX = /^[a-z0-9-]{3,60}$/;

// Anti-abuse caps for the public submission surface.
export const HONEYPOT_FIELD = "website_url";
export const MIN_FILL_MS = 3_000;
export const RATE_LIMIT = { capacity: 5, windowMs: 60_000 };
export const DAILY_SUBMISSION_CAP = 500;
export const MAX_BODY_BYTES = 50_000;
export const MAX_FIELD_LEN = 160;
export const MAX_TEXTAREA_LEN = 2_000;
export const MAX_ESTIMATED_VALUE = 1_000_000_000;
