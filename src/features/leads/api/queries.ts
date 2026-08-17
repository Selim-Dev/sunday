import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { baseQuery, canWriteRecord, scopeFilter } from "@/server/guard";
import type { SessionUser } from "@/lib/rbac";
import { Lead } from "@/features/leads/model/lead.model";
import "@/features/auth/model/user.model";
import "@/features/tags/model/tag.model";
import type { LeadDTO, LeadListResult } from "@/features/leads/types";

const SORTABLE = new Set([
  "name",
  "companyName",
  "contactPerson",
  "status",
  "priority",
  "estimatedValue",
  "nextFollowUpAt",
  "updatedAt",
  "createdAt",
]);

export type LeadListParams = {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  filters?: Record<string, string>;
};

type RawLead = Record<string, unknown> & {
  ownerId?: { id: string; name: string } | string | null;
  assignedById?: { id: string; name: string } | string | null;
  tagIds?: unknown;
};

/** A ref is either populated (object) or a bare id — normalise both shapes. */
function resolveRef(ref: RawLead["ownerId"]) {
  const populated = ref && typeof ref === "object" ? (ref as { id: string; name: string }) : null;
  return { populated, id: populated?.id ?? (typeof ref === "string" ? ref : undefined) };
}

function resolveTags(raw: RawLead): { id: string; name: string; color: string }[] {
  if (!Array.isArray(raw.tagIds)) return [];
  return raw.tagIds
    .filter((x): x is { id: string; name: string; color?: string } => Boolean(x) && typeof x === "object" && "name" in x)
    .map((x) => ({ id: String(x.id), name: x.name, color: x.color ?? "steel" }));
}

function toDTO(raw: RawLead): LeadDTO {
  const owner = resolveRef(raw.ownerId);
  const assignedBy = resolveRef(raw.assignedById);
  return {
    ...(raw as unknown as LeadDTO),
    owner: owner.populated,
    ownerId: owner.id ?? "",
    assignedBy: assignedBy.populated,
    assignedById: assignedBy.id,
    tags: resolveTags(raw),
  };
}

function buildFilter(filters: Record<string, string> = {}, q?: string) {
  const f: Record<string, unknown> = {};
  if (filters.archived === "1") f.isDeleted = true;
  if (filters.status) f.status = filters.status;
  if (filters.source) f.source = filters.source;
  if (filters.priority) f.priority = filters.priority;
  if (filters.owner && Types.ObjectId.isValid(filters.owner)) f.ownerId = new Types.ObjectId(filters.owner);
  if (filters.industry) f.industry = filters.industry;
  if (filters.tag && Types.ObjectId.isValid(filters.tag)) f.tagIds = new Types.ObjectId(filters.tag);
  if (filters.city) f.city = new RegExp(`^${escapeRegex(filters.city)}`, "i");
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    f.$or = [{ name: rx }, { companyName: rx }, { contactPerson: rx }];
  }
  return f;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listLeads(
  user: SessionUser,
  params: LeadListParams,
): Promise<LeadListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(params.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(params.pageSize ?? 40) || 40));

  const filter = await baseQuery(user, "lead", buildFilter(params.filters, params.q));

  const sortField = params.sort?.replace(/^-/, "") ?? "updatedAt";
  const sortDir = params.sort?.startsWith("-") ? -1 : params.sort ? 1 : -1;
  const sort: Record<string, 1 | -1> = SORTABLE.has(sortField)
    ? { [sortField]: sortDir as 1 | -1 }
    : { updatedAt: -1 };

  const [docs, total] = await Promise.all([
    Lead.find(filter)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate("ownerId", "name")
      .lean(),
    Lead.countDocuments(filter),
  ]);

  return { rows: docs.map((d) => toDTO(serializeDoc<RawLead>(d))), total };
}

export async function getLeadById(
  user: SessionUser,
  id: string,
): Promise<LeadDTO | null> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) return null;
  // Detail is viewable even when archived (so it can be restored); scope still applies.
  const filter = { _id: new Types.ObjectId(id), ...(await scopeFilter(user, "lead")) };
  const doc = await Lead.findOne(filter)
    .populate("ownerId", "name")
    .populate("assignedById", "name")
    .populate("tagIds", "name color")
    .lean();
  if (!doc) return null;
  return { ...toDTO(serializeDoc<RawLead>(doc)), readOnly: !(await canWriteRecord(user, "lead", doc)) };
}

export async function listLeadOptions(user: SessionUser): Promise<{ id: string; label: string }[]> {
  await connectDb();
  const filter = await baseQuery(user, "lead", {});
  const docs = await Lead.find(filter).select("name companyName").sort({ updatedAt: -1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), label: `${d.name as string} — ${d.companyName as string}` }));
}

export async function getLeadBoard(
  user: SessionUser,
  filters: Record<string, string> = {},
): Promise<LeadDTO[]> {
  await connectDb();
  const filter = await baseQuery(user, "lead", buildFilter(filters));
  const docs = await Lead.find(filter)
    .sort({ updatedAt: -1 })
    .limit(500)
    .populate("ownerId", "name")
    .lean();
  return docs.map((d) => toDTO(serializeDoc<RawLead>(d)));
}
