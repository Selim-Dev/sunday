import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { baseQuery, canWriteRecord, scopeFilter } from "@/server/guard";
import type { SessionUser } from "@/lib/rbac";
import { Contact } from "@/features/contacts/model/contact.model";
import "@/features/accounts/model/account.model";
import "@/features/auth/model/user.model";
import "@/features/tags/model/tag.model";
import type { ContactDTO, ContactListResult } from "@/features/contacts/types";
import type { Option } from "@/features/accounts/types";

const SORTABLE = new Set([
  "firstName",
  "lastName",
  "status",
  "contactType",
  "updatedAt",
  "createdAt",
  "lastActivityAt",
]);

export type ContactListParams = {
  page?: number;
  pageSize?: number;
  sort?: string;
  q?: string;
  filters?: Record<string, string>;
};

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type RawContact = Record<string, unknown> & {
  ownerId?: { id: string; name: string } | string | null;
  accountId?: { id: string; name: string } | string | null;
  tagIds?: unknown;
};

function resolveTags(raw: RawContact): { id: string; name: string; color: string }[] {
  if (!Array.isArray(raw.tagIds)) return [];
  return raw.tagIds
    .filter((x): x is { id: string; name: string; color?: string } => Boolean(x) && typeof x === "object" && "name" in x)
    .map((x) => ({ id: String(x.id), name: x.name, color: x.color ?? "steel" }));
}

function toDTO(raw: RawContact): ContactDTO {
  const owner = raw.ownerId && typeof raw.ownerId === "object" ? (raw.ownerId as { id: string; name: string }) : null;
  const account = raw.accountId && typeof raw.accountId === "object" ? (raw.accountId as { id: string; name: string }) : null;
  const dto = raw as unknown as ContactDTO;
  return {
    ...dto,
    fullName: `${dto.firstName} ${dto.lastName}`,
    owner,
    ownerId: owner?.id ?? (typeof raw.ownerId === "string" ? raw.ownerId : ""),
    account,
    accountId: account?.id ?? (typeof raw.accountId === "string" ? raw.accountId : undefined),
    tags: resolveTags(raw),
  };
}

function buildFilter(filters: Record<string, string> = {}, q?: string) {
  const f: Record<string, unknown> = {};
  if (filters.archived === "1") f.isDeleted = true;
  if (filters.status) f.status = filters.status;
  if (filters.contactType) f.contactType = filters.contactType;
  if (filters.owner && Types.ObjectId.isValid(filters.owner)) f.ownerId = new Types.ObjectId(filters.owner);
  if (filters.account && Types.ObjectId.isValid(filters.account)) f.accountId = new Types.ObjectId(filters.account);
  if (filters.tag && Types.ObjectId.isValid(filters.tag)) f.tagIds = new Types.ObjectId(filters.tag);
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    f.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }];
  }
  return f;
}

export async function listContacts(
  user: SessionUser,
  params: ContactListParams,
): Promise<ContactListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(params.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(params.pageSize ?? 40) || 40));
  const filter = await baseQuery(user, "contact", buildFilter(params.filters, params.q));

  const sortField = params.sort?.replace(/^-/, "") ?? "updatedAt";
  const sortDir = params.sort?.startsWith("-") ? -1 : params.sort ? 1 : -1;
  const sort: Record<string, 1 | -1> = SORTABLE.has(sortField)
    ? { [sortField]: sortDir as 1 | -1 }
    : { updatedAt: -1 };

  const [docs, total] = await Promise.all([
    Contact.find(filter)
      .sort(sort)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate("ownerId", "name")
      .populate("accountId", "name")
      .lean(),
    Contact.countDocuments(filter),
  ]);

  return { rows: docs.map((d) => toDTO(serializeDoc<RawContact>(d))), total };
}

export async function getContactById(user: SessionUser, id: string): Promise<ContactDTO | null> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) return null;
  const filter = { _id: new Types.ObjectId(id), ...(await scopeFilter(user, "contact")) };
  const doc = await Contact.findOne(filter)
    .populate("ownerId", "name")
    .populate("accountId", "name")
    .populate("tagIds", "name color")
    .lean();
  if (!doc) return null;
  return {
    ...toDTO(serializeDoc<RawContact>(doc)),
    readOnly: !(await canWriteRecord(user, "contact", doc)),
  };
}

export type ContactDuplicate = { id: string; fullName: string; email?: string; mobile?: string };

export async function findContactDuplicates(
  user: SessionUser,
  email?: string,
  mobile?: string,
  excludeId?: string,
): Promise<ContactDuplicate[]> {
  await connectDb();
  const or: Record<string, unknown>[] = [];
  if (email?.trim()) or.push({ email: email.trim().toLowerCase() });
  if (mobile?.trim()) or.push({ mobile: mobile.trim() });
  if (or.length === 0) return [];
  // Scope to the caller's visibility so the duplicate check can't leak the
  // name/email/mobile of contacts outside their access scope.
  const filter: Record<string, unknown> = {
    $or: or,
    isDeleted: false,
    ...(await scopeFilter(user, "contact")),
  };
  if (excludeId && Types.ObjectId.isValid(excludeId)) filter._id = { $ne: new Types.ObjectId(excludeId) };
  const docs = await Contact.find(filter).select("firstName lastName email mobile").limit(5).lean();
  return docs.map((d) => ({
    id: String(d._id),
    fullName: `${d.firstName} ${d.lastName}`,
    email: d.email as string | undefined,
    mobile: d.mobile as string | undefined,
  }));
}

export async function listContactOptions(user: SessionUser): Promise<Option[]> {
  await connectDb();
  const filter = await baseQuery(user, "contact", {});
  const docs = await Contact.find(filter).select("firstName lastName").sort({ firstName: 1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), label: `${d.firstName} ${d.lastName}` }));
}
