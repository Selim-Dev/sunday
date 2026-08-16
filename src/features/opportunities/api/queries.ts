import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { baseQuery, canWriteRecord, scopeFilter } from "@/server/guard";
import type { SessionUser } from "@/lib/rbac";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import "@/features/accounts/model/account.model";
import "@/features/contacts/model/contact.model";
import "@/features/auth/model/user.model";
import "@/features/tags/model/tag.model";
import type { OpportunityDTO, OpportunityListResult } from "@/features/opportunities/types";

const SORTABLE = new Set([
  "name",
  "stage",
  "estimatedValue",
  "expectedCloseDate",
  "probability",
  "updatedAt",
  "createdAt",
]);

export type OpportunityListParams = {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  filters?: Record<string, string>;
};

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type RawOpp = Record<string, unknown> & {
  ownerId?: { id: string; name: string } | string | null;
  accountId?: { id: string; name: string } | string | null;
  relatedContactId?: { id: string; firstName: string; lastName: string } | string | null;
  tagIds?: unknown;
};

function resolveTags(raw: RawOpp): { id: string; name: string; color: string }[] {
  if (!Array.isArray(raw.tagIds)) return [];
  return raw.tagIds
    .filter((x): x is { id: string; name: string; color?: string } => Boolean(x) && typeof x === "object" && "name" in x)
    .map((x) => ({ id: String(x.id), name: x.name, color: x.color ?? "steel" }));
}

function toDTO(raw: RawOpp): OpportunityDTO {
  const owner = raw.ownerId && typeof raw.ownerId === "object" ? (raw.ownerId as { id: string; name: string }) : null;
  const account = raw.accountId && typeof raw.accountId === "object" ? (raw.accountId as { id: string; name: string }) : null;
  const c = raw.relatedContactId && typeof raw.relatedContactId === "object"
    ? (raw.relatedContactId as { id: string; firstName: string; lastName: string })
    : null;
  const dto = raw as unknown as OpportunityDTO;
  return {
    ...dto,
    owner,
    ownerId: owner?.id ?? (typeof raw.ownerId === "string" ? raw.ownerId : ""),
    account,
    accountId: account?.id ?? (typeof raw.accountId === "string" ? raw.accountId : ""),
    relatedContact: c ? { id: c.id, name: `${c.firstName} ${c.lastName}` } : null,
    relatedContactId: c?.id ?? (typeof raw.relatedContactId === "string" ? raw.relatedContactId : undefined),
    tags: resolveTags(raw),
  };
}

function buildFilter(filters: Record<string, string> = {}, q?: string) {
  const f: Record<string, unknown> = {};
  if (filters.archived === "1") f.isDeleted = true;
  if (filters.stage) f.stage = filters.stage;
  if (filters.priority) f.priority = filters.priority;
  if (filters.owner && Types.ObjectId.isValid(filters.owner)) f.ownerId = new Types.ObjectId(filters.owner);
  if (filters.account && Types.ObjectId.isValid(filters.account)) f.accountId = new Types.ObjectId(filters.account);
  if (filters.tag && Types.ObjectId.isValid(filters.tag)) f.tagIds = new Types.ObjectId(filters.tag);
  if (q) f.name = new RegExp(escapeRegex(q), "i");
  return f;
}

const POPULATE = [
  { path: "ownerId", select: "name" },
  { path: "accountId", select: "name" },
  { path: "relatedContactId", select: "firstName lastName" },
] as const;

export async function listOpportunities(
  user: SessionUser,
  params: OpportunityListParams,
): Promise<OpportunityListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(params.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(params.pageSize ?? 40) || 40));
  const filter = await baseQuery(user, "opportunity", buildFilter(params.filters, params.q));

  const sortField = params.sort?.replace(/^-/, "") ?? "updatedAt";
  const sortDir = params.sort?.startsWith("-") ? -1 : params.sort ? 1 : -1;
  const sort: Record<string, 1 | -1> = SORTABLE.has(sortField)
    ? { [sortField]: sortDir as 1 | -1 }
    : { updatedAt: -1 };

  const [docs, total] = await Promise.all([
    Opportunity.find(filter).sort(sort).skip((page - 1) * pageSize).limit(pageSize).populate(POPULATE as never).lean(),
    Opportunity.countDocuments(filter),
  ]);
  return { rows: docs.map((d) => toDTO(serializeDoc<RawOpp>(d))), total };
}

export async function getOpportunityBoard(
  user: SessionUser,
  filters: Record<string, string> = {},
): Promise<OpportunityDTO[]> {
  await connectDb();
  const filter = await baseQuery(user, "opportunity", buildFilter(filters));
  const docs = await Opportunity.find(filter).sort({ updatedAt: -1 }).limit(500).populate(POPULATE as never).lean();
  return docs.map((d) => toDTO(serializeDoc<RawOpp>(d)));
}

export async function listOpportunityOptions(user: SessionUser): Promise<{ id: string; label: string }[]> {
  await connectDb();
  const filter = await baseQuery(user, "opportunity", {});
  const docs = await Opportunity.find(filter).select("name").sort({ updatedAt: -1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), label: d.name as string }));
}

export async function getOpportunityById(user: SessionUser, id: string): Promise<OpportunityDTO | null> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) return null;
  const filter = { _id: new Types.ObjectId(id), ...(await scopeFilter(user, "opportunity")) };
  const doc = await Opportunity.findOne(filter).populate(POPULATE as never).populate("tagIds", "name color").lean();
  if (!doc) return null;
  return {
    ...toDTO(serializeDoc<RawOpp>(doc)),
    readOnly: !(await canWriteRecord(user, "opportunity", doc)),
  };
}
