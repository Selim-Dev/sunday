import "server-only";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { AuditLog } from "@/features/audit/model/audit-log.model";

export type AuditEntry = {
  id: string;
  userName?: string;
  action: string;
  entityType?: string;
  entityName?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
};

export type AuditListResult = { rows: AuditEntry[]; total: number };

export async function listAudit(opts: {
  page?: number;
  pageSize?: number;
  action?: string;
  entityType?: string;
  q?: string;
}): Promise<AuditListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(opts.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(opts.pageSize ?? 40) || 40));

  const filter: Record<string, unknown> = {};
  if (opts.action) filter.action = opts.action;
  if (opts.entityType) filter.entityType = opts.entityType;
  if (opts.q) {
    const rx = new RegExp(opts.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ entityName: rx }, { userName: rx }];
  }

  const [docs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    rows: docs.map((d) => {
      const raw = serializeDoc<Record<string, unknown>>(d);
      return {
        id: raw.id as string,
        userName: raw.userName as string | undefined,
        action: raw.action as string,
        entityType: raw.entityType as string | undefined,
        entityName: raw.entityName as string | undefined,
        before: raw.before as Record<string, unknown> | undefined,
        after: raw.after as Record<string, unknown> | undefined,
        ipAddress: raw.ipAddress as string | undefined,
        createdAt: raw.createdAt as string,
      };
    }),
    total,
  };
}
