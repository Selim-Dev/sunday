import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { baseQuery, canWriteRecord, scopeFilter } from "@/server/guard";
import type { SessionUser } from "@/lib/rbac";
import { Account } from "@/features/accounts/model/account.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import "@/features/auth/model/user.model";
import "@/features/tags/model/tag.model";
import type { AccountDTO, AccountListResult, Option } from "@/features/accounts/types";

const SORTABLE = new Set(["name", "status", "industry", "city", "updatedAt", "createdAt", "lastActivityAt"]);

export type AccountListParams = {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  filters?: Record<string, string>;
};

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type RawAccount = Record<string, unknown> & {
  ownerId?: { id: string; name: string } | string | null;
  tagIds?: unknown;
};

function resolveTags(raw: RawAccount): { id: string; name: string; color: string }[] {
  if (!Array.isArray(raw.tagIds)) return [];
  return raw.tagIds
    .filter((x): x is { id: string; name: string; color?: string } => Boolean(x) && typeof x === "object" && "name" in x)
    .map((x) => ({ id: String(x.id), name: x.name, color: x.color ?? "steel" }));
}

function toDTO(raw: RawAccount): AccountDTO {
  const owner = raw.ownerId && typeof raw.ownerId === "object" ? (raw.ownerId as { id: string; name: string }) : null;
  return {
    ...(raw as unknown as AccountDTO),
    owner,
    ownerId: owner?.id ?? (typeof raw.ownerId === "string" ? raw.ownerId : ""),
    tags: resolveTags(raw),
  };
}

function buildFilter(filters: Record<string, string> = {}, q?: string) {
  const f: Record<string, unknown> = {};
  if (filters.archived === "1") f.isDeleted = true;
  if (filters.status) f.status = filters.status;
  if (filters.industry) f.industry = filters.industry;
  // Guard ObjectId construction — a malformed ?owner=/?tag= param would otherwise
  // throw a BSONError and 500 the whole list request.
  if (filters.owner && Types.ObjectId.isValid(filters.owner)) f.ownerId = new Types.ObjectId(filters.owner);
  if (filters.tag && Types.ObjectId.isValid(filters.tag)) f.tagIds = new Types.ObjectId(filters.tag);
  if (q) f.name = new RegExp(escapeRegex(q), "i");
  return f;
}

export async function listAccounts(
  user: SessionUser,
  params: AccountListParams,
): Promise<AccountListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(params.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(params.pageSize ?? 40) || 40));
  const filter = await baseQuery(user, "account", buildFilter(params.filters, params.q));

  const sortField = params.sort?.replace(/^-/, "") ?? "updatedAt";
  const sortDir = params.sort?.startsWith("-") ? -1 : params.sort ? 1 : -1;
  const sort: Record<string, 1 | -1> = SORTABLE.has(sortField)
    ? { [sortField]: sortDir as 1 | -1 }
    : { updatedAt: -1 };

  const [docs, total] = await Promise.all([
    Account.find(filter).sort(sort).skip((page - 1) * pageSize).limit(pageSize).populate("ownerId", "name").lean(),
    Account.countDocuments(filter),
  ]);

  const ids = docs.map((d) => d._id as Types.ObjectId);
  const [contactCounts, oppCounts] = await Promise.all([
    Contact.aggregate<{ _id: Types.ObjectId; n: number }>([
      { $match: { accountId: { $in: ids }, isDeleted: false } },
      { $group: { _id: "$accountId", n: { $sum: 1 } } },
    ]),
    Opportunity.aggregate<{ _id: Types.ObjectId; n: number }>([
      { $match: { accountId: { $in: ids }, isDeleted: false, stage: { $nin: ["won", "lost"] } } },
      { $group: { _id: "$accountId", n: { $sum: 1 } } },
    ]),
  ]);
  const cMap = new Map(contactCounts.map((c) => [String(c._id), c.n]));
  const oMap = new Map(oppCounts.map((o) => [String(o._id), o.n]));

  const rows = docs.map((d) => {
    const dto = toDTO(serializeDoc<RawAccount>(d));
    dto.contactsCount = cMap.get(dto.id) ?? 0;
    dto.openOpportunitiesCount = oMap.get(dto.id) ?? 0;
    return dto;
  });

  return { rows, total };
}

export async function getAccountById(user: SessionUser, id: string): Promise<AccountDTO | null> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) return null;
  const filter = { _id: new Types.ObjectId(id), ...(await scopeFilter(user, "account")) };
  const doc = await Account.findOne(filter).populate("ownerId", "name").populate("tagIds", "name color").lean();
  if (!doc) return null;
  return {
    ...toDTO(serializeDoc<RawAccount>(doc)),
    readOnly: !(await canWriteRecord(user, "account", doc)),
  };
}

export async function listAccountOptions(user: SessionUser): Promise<Option[]> {
  await connectDb();
  const filter = await baseQuery(user, "account", {});
  const docs = await Account.find(filter).select("name").sort({ name: 1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), label: d.name as string }));
}
