/**
 * Non-destructive index migration. Runs `syncIndexes()` on every model so an
 * EXISTING tenant builds any new indexes (Rounds 1–3) without wiping data —
 * unlike the seed script, which resets business collections. Run with:
 *   npm run migrate
 */
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { User } from "@/features/auth/model/user.model";
import { Role } from "@/features/auth/model/role.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Account } from "@/features/accounts/model/account.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Activity } from "@/features/activities/model/activity.model";
import { Note } from "@/features/notes/model/note.model";
import { Task } from "@/features/tasks/model/task.model";
import { Tag } from "@/features/tags/model/tag.model";
import { Approval } from "@/features/approvals/model/approval.model";
import { Notification } from "@/features/notifications/model/notification.model";
import { AutomationRule } from "@/features/automations/model/automation-rule.model";
import { SavedView } from "@/features/views/model/saved-view.model";
import { Goal } from "@/features/goals/model/goal.model";
import { AuditLog } from "@/features/audit/model/audit-log.model";
import { LeadForm } from "@/features/forms/model/lead-form.model";
import { Favorite } from "@/features/favorites/model/favorite.model";
import { Attachment } from "@/features/attachments/model/attachment.model";
import { PasswordResetToken } from "@/features/auth/model/password-reset-token.model";
import { Setting } from "@/features/admin/model/setting.model";

const MODELS = {
  User, Role, Lead, Account, Contact, Opportunity, Activity, Note, Task, Tag,
  Approval, Notification, AutomationRule, SavedView, Goal, AuditLog, LeadForm,
  Favorite, Attachment, PasswordResetToken, Setting,
};

const SHAREABLE = { Lead, Contact, Account, Opportunity, Task } as const;

/**
 * Backfill for mention sharing: every commentMention notification raised before
 * `sharedWithIds` existed points at a record its recipient may not be scoped to
 * see, so the notification dead-ends on a 404. Re-grant those reads.
 */
async function backfillMentionShares() {
  const mentions = await Notification.find({
    type: "commentMention",
    relatedType: { $in: Object.keys(SHAREABLE) as (keyof typeof SHAREABLE)[] },
    relatedId: { $ne: null },
  })
    .select("userId relatedType relatedId")
    .lean();

  let granted = 0;
  for (const n of mentions) {
    const Model = SHAREABLE[n.relatedType as keyof typeof SHAREABLE];
    if (!Model) continue;
    const res = await (Model as typeof Lead).updateOne(
      { _id: n.relatedId },
      { $addToSet: { sharedWithIds: n.userId } },
    );
    if (res.modifiedCount) granted++;
  }
  console.log(`Mention shares backfilled: ${granted} new grant(s) over ${mentions.length} mention(s).`);
}

async function migrate() {
  await connectDb();
  console.log("Connected. Syncing indexes (non-destructive)…");
  const results = await Promise.allSettled(
    Object.entries(MODELS).map(async ([name, m]) => {
      await m.syncIndexes();
      return name;
    }),
  );
  let ok = 0;
  for (const [i, r] of results.entries()) {
    const name = Object.keys(MODELS)[i];
    if (r.status === "fulfilled") ok++;
    else console.error(`  ✗ ${name}:`, r.reason);
  }
  console.log(`Indexes synced for ${ok}/${results.length} models. ✅`);

  await backfillMentionShares();

  await mongoose.disconnect();
  process.exit(results.every((r) => r.status === "fulfilled") ? 0 : 1);
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
