import "server-only";
import { headers } from "next/headers";
import { AuditLog, type AuditAction } from "@/features/audit/model/audit-log.model";

export type AuditInput = {
  userId: string;
  userName?: string;
  action: AuditAction;
  entityType?: string;
  entityId?: string;
  entityName?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
};

/** Append an audit-log entry. Best-effort: never throws into the calling mutation. */
export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    let ipAddress: string | undefined;
    try {
      const h = await headers();
      ipAddress =
        h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? undefined;
    } catch {
      // headers() unavailable outside a request (e.g. seed script) — ignore.
    }
    await AuditLog.create({ ...input, ipAddress });
  } catch (err) {
    console.error("[audit] failed to write entry", err);
  }
}

/**
 * Pick watched fields from a serialized doc snapshot, normalizing "" → undefined
 * so empty-string vs missing never produces a noise diff.
 */
export function auditSnapshot(
  obj: Record<string, unknown>,
  fields: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = obj[f];
    out[f] = v === "" ? undefined : v;
  }
  return out;
}

/** Compute a shallow before/after diff of the changed fields only. */
export function diffFields<T extends Record<string, unknown>>(
  before: T,
  after: T,
  fields: (keyof T)[],
): { before: Partial<T>; after: Partial<T> } {
  const b: Partial<T> = {};
  const a: Partial<T> = {};
  for (const f of fields) {
    if (JSON.stringify(before[f]) !== JSON.stringify(after[f])) {
      b[f] = before[f];
      a[f] = after[f];
    }
  }
  return { before: b, after: a };
}
