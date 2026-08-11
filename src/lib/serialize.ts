import "server-only";
import { Types } from "mongoose";

/**
 * Convert a Mongoose document / lean object into a plain JSON-safe DTO:
 * ObjectId → string, Date → ISO string, `_id` → `id`, drops `__v` and Buffers.
 * Always use `.lean()` on read queries before passing here.
 */
export function serializeDoc<T = Record<string, unknown>>(input: unknown): T {
  return normalize(input) as T;
}

function normalize(value: unknown): unknown {
  if (value == null) return value;
  if (value instanceof Types.ObjectId) return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Buffer.isBuffer(value)) return undefined;
  if (Array.isArray(value)) return value.map(normalize);

  if (typeof value === "object") {
    const obj = value as Record<string, unknown> & { toObject?: () => unknown };
    if (typeof obj.toObject === "function") return normalize(obj.toObject());

    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (key === "__v") continue;
      if (key === "_id") {
        out.id = normalize(val);
        continue;
      }
      out[key] = normalize(val);
    }
    return out;
  }

  return value;
}
