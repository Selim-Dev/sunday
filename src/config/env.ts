import "server-only";
import { z } from "zod";

const schema = z.object({
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine((v) => v.startsWith("mongodb"), "MONGODB_URI must be a mongodb connection string"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  SESSION_MAX_AGE: z.coerce.number().int().positive().default(3600),
  // Read/write token for Vercel Blob (file uploads). Auto-injected by Vercel when a
  // Blob store is connected to the project; optional so the build/deploy doesn't fail
  // before Blob is set up — saveUpload() throws a clear error at runtime if missing.
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(10_485_760),
  // Shared secret for the follow-up cron route. When set, the route requires a matching
  // `Authorization: Bearer <CRON_SECRET>` header (Vercel cron injects this automatically).
  CRON_SECRET: z.string().optional(),
  // Transactional email (Resend). All email is gated on RESEND_API_KEY being present —
  // without it the app degrades to in-app notifications only (dev logs the payload).
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  // Absolute base URL used to build links in emails. Falls back to Vercel's URL.
  // An empty value is treated as unset (a common "leave blank" pattern in .env/CI).
  NEXT_PUBLIC_APP_URL: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().url().optional(),
  ),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "❌ Invalid environment configuration:",
    z.flattenError(parsed.error).fieldErrors,
  );
  throw new Error("Invalid environment configuration. See .env.example");
}

export const env = parsed.data;
