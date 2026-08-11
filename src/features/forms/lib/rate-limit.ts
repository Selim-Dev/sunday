import "server-only";
import { RATE_LIMIT } from "@/features/forms/constants";

type Bucket = { tokens: number; last: number };

// Hot-reload-safe, like db.ts. NOTE: in-memory — on serverless each instance has
// its own map, so this is a mitigation, not a guarantee; the durable per-form
// daily cap is the real backstop.
const g = globalThis as unknown as { _leadFormBuckets?: Map<string, Bucket> };
const buckets = (g._leadFormBuckets ??= new Map<string, Bucket>());

const MAX_TRACKED_IPS = 10_000;

/** Best-effort per-IP token bucket: RATE_LIMIT.capacity submissions per windowMs. */
export function allowSubmission(ip: string): boolean {
  const now = Date.now();

  if (buckets.size > MAX_TRACKED_IPS) {
    for (const [key, b] of buckets) {
      if (now - b.last >= RATE_LIMIT.windowMs) buckets.delete(key);
    }
    if (buckets.size > MAX_TRACKED_IPS) buckets.clear();
  }

  const bucket = buckets.get(ip) ?? { tokens: RATE_LIMIT.capacity, last: now };
  const refill = ((now - bucket.last) / RATE_LIMIT.windowMs) * RATE_LIMIT.capacity;
  bucket.tokens = Math.min(RATE_LIMIT.capacity, bucket.tokens + refill);
  bucket.last = now;

  if (bucket.tokens < 1) {
    buckets.set(ip, bucket);
    return false;
  }
  bucket.tokens -= 1;
  buckets.set(ip, bucket);
  return true;
}
