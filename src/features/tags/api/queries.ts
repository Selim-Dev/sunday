import "server-only";
import type { Model } from "mongoose";
import { connectDb } from "@/lib/db";
import { Tag } from "@/features/tags/model/tag.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";

export type TagDTO = { id: string; name: string; color: string };

export type TagUsageDTO = TagDTO & { usage: number };

export async function listTags(): Promise<TagDTO[]> {
  await connectDb();
  const docs = await Tag.find().sort({ name: 1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), name: d.name as string, color: (d.color as string) ?? "steel" }));
}

/** Tags + live-record usage counts — one aggregation per taggable collection, not N×4. */
export async function listTagsWithUsage(): Promise<TagUsageDTO[]> {
  await connectDb();
  const tags = await listTags();
  const models = [Lead, Contact, Account, Opportunity] as unknown as Model<unknown>[];
  const perModel = await Promise.all(
    models.map((M) =>
      M.aggregate<{ _id: unknown; n: number }>([
        { $match: { isDeleted: false, "tagIds.0": { $exists: true } } },
        { $unwind: "$tagIds" },
        { $group: { _id: "$tagIds", n: { $sum: 1 } } },
      ]),
    ),
  );
  const usage = new Map<string, number>();
  for (const rows of perModel) {
    for (const row of rows) {
      const key = String(row._id);
      usage.set(key, (usage.get(key) ?? 0) + row.n);
    }
  }
  return tags.map((tag) => ({ ...tag, usage: usage.get(tag.id) ?? 0 }));
}

export async function tagsByIds(ids: string[]): Promise<TagDTO[]> {
  if (!ids?.length) return [];
  await connectDb();
  const docs = await Tag.find({ _id: { $in: ids } }).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  // Preserve the order the ids were given in.
  return ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((d) => ({ id: String(d!._id), name: d!.name as string, color: (d!.color as string) ?? "steel" }));
}
