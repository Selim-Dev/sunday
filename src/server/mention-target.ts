import "server-only";
import { Types } from "mongoose";
import { notify } from "@/lib/notify";
import { MAX_MENTIONS, extractMentionIds, stripMentions } from "@/lib/mentions";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Task } from "@/features/tasks/model/task.model";
import { Activity } from "@/features/activities/model/activity.model";
import { User } from "@/features/auth/model/user.model";

export type MentionTarget = {
  relatedType?: "Lead" | "Contact" | "Account" | "Opportunity" | "Task";
  relatedId?: string;
  recordName: string;
};

export type MentionedUser = { _id: Types.ObjectId; name: string };

/** Server-side extraction is the single source of truth — no client array is accepted. */
export async function resolveMentionedUsers(body: string): Promise<MentionedUser[]> {
  const ids = extractMentionIds(body).slice(0, MAX_MENTIONS);
  if (!ids.length) return [];
  return User.find({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) }, isActive: true })
    .select("name")
    .lean<MentionedUser[]>();
}

/** One commentMention notification per mentioned user ≠ actor (best-effort, concurrent). */
export async function notifyMentions(input: {
  actor: { userId: string; name: string };
  mentioned: MentionedUser[];
  body: string;
  relatedType: string;
  relatedId: string;
}): Promise<void> {
  const recipients = input.mentioned.filter((m) => String(m._id) !== input.actor.userId);
  if (!recipients.length) return;
  const target = await resolveMentionTarget(input.relatedType, input.relatedId);
  // Pulling someone into a thread has to make the record readable for them —
  // otherwise the notification lands on a record their scope hides (a 404).
  await shareRecordWith(target, recipients);
  const snippet = stripMentions(input.body).slice(0, 140);
  await Promise.all(
    recipients.map((m) =>
      notify({
        userId: String(m._id),
        type: "commentMention",
        title: `${input.actor.name} mentioned you on ${target.recordName}`,
        body: snippet,
        relatedType: target.relatedType,
        relatedId: target.relatedId,
      }),
    ),
  );
}

const FALLBACK: MentionTarget = { recordName: "a record" };

const TARGET_MODEL = { Lead, Contact, Account, Opportunity, Task } as const;

/**
 * Read-only grant: the mentioned users go on the record's `sharedWithIds`, which
 * `scopeFilter`/`taskVisibleFilter` treat as visible. Writes stay owner-only —
 * `guard`/`guardTask` still compare against `ownerId`/`assignedToId`.
 */
async function shareRecordWith(target: MentionTarget, users: MentionedUser[]): Promise<void> {
  if (!target.relatedType || !target.relatedId) return;
  const Model = TARGET_MODEL[target.relatedType];
  if (!Model) return;
  try {
    await (Model as typeof Lead).updateOne(
      { _id: new Types.ObjectId(target.relatedId) },
      { $addToSet: { sharedWithIds: { $each: users.map((u) => u._id) } } },
    );
  } catch (err) {
    // Best-effort, like the notification itself — never fail the note write.
    console.error("[mentions] failed to share record", err);
  }
}

/**
 * Resolves the record a mention notification should link to. Notes on an Activity
 * resolve to the Activity's own parent (single-level recursion, enforced by `depth`).
 */
export async function resolveMentionTarget(
  relatedType: string,
  relatedId: string,
): Promise<MentionTarget> {
  return resolve(relatedType, relatedId, 0);
}

async function resolve(
  relatedType: string,
  relatedId: string,
  depth: number,
): Promise<MentionTarget> {
  if (!Types.ObjectId.isValid(relatedId)) return FALLBACK;
  switch (relatedType) {
    case "Lead": {
      const doc = await Lead.findById(relatedId).select("name").lean();
      return doc ? { relatedType, relatedId, recordName: doc.name } : FALLBACK;
    }
    case "Account": {
      const doc = await Account.findById(relatedId).select("name").lean();
      return doc ? { relatedType, relatedId, recordName: doc.name } : FALLBACK;
    }
    case "Opportunity": {
      const doc = await Opportunity.findById(relatedId).select("name").lean();
      return doc ? { relatedType, relatedId, recordName: doc.name } : FALLBACK;
    }
    case "Contact": {
      const doc = await Contact.findById(relatedId).select("firstName lastName").lean();
      return doc
        ? { relatedType, relatedId, recordName: `${doc.firstName} ${doc.lastName}`.trim() }
        : FALLBACK;
    }
    case "Task": {
      const doc = await Task.findById(relatedId).select("title").lean();
      return doc ? { relatedType, relatedId, recordName: doc.title } : FALLBACK;
    }
    case "Activity": {
      if (depth > 0) return FALLBACK;
      const doc = await Activity.findById(relatedId).select("relatedType relatedId").lean();
      return doc ? resolve(doc.relatedType, String(doc.relatedId), depth + 1) : FALLBACK;
    }
    default:
      return FALLBACK;
  }
}
