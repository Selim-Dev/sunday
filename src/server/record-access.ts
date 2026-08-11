import "server-only";
import { Types } from "mongoose";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import type { ModuleKey } from "@/config/rbac.config";
import { scopeFilter, teamMemberIds } from "@/server/guard";
import { Lead } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Task } from "@/features/tasks/model/task.model";
import { Note } from "@/features/notes/model/note.model";
import { Activity } from "@/features/activities/model/activity.model";
import { Approval } from "@/features/approvals/model/approval.model";
import { taskVisibleFilter } from "@/features/tasks/api/queries";

export type RecordAccess = "ok" | "forbidden" | "notFound";

const ENTITY_MODULE: Record<string, ModuleKey> = {
  Lead: "lead",
  Contact: "contact",
  Account: "account",
  Opportunity: "opportunity",
  Task: "task",
};

/**
 * Re-verify record visibility with the same semantics as each feature's
 * getXById: ownerId scope (archived allowed) for the four CRM entities,
 * assignedToId scope + isDeleted:false for tasks. Polymorphic children
 * (Note/Activity) resolve to their parent record; Approvals mirror
 * listApprovals visibility (participant, or approval-module scope).
 */
export async function checkRecordAccess(
  user: SessionUser,
  entityType: string,
  entityId: string,
  depth = 0,
): Promise<RecordAccess> {
  if (depth > 2 || !Types.ObjectId.isValid(entityId)) return "notFound";
  const id = new Types.ObjectId(entityId);

  const moduleKey = ENTITY_MODULE[entityType];
  if (moduleKey) {
    if (!can(user.permissions, moduleKey, "view")) return "forbidden";
    let rec: unknown;
    if (entityType === "Task") {
      rec = await Task.findOne({ _id: id, isDeleted: false, ...(await taskVisibleFilter(user)) })
        .select("_id")
        .lean();
    } else {
      const filter = { _id: id, ...(await scopeFilter(user, moduleKey)) };
      const Model =
        entityType === "Lead"
          ? Lead
          : entityType === "Contact"
            ? Contact
            : entityType === "Account"
              ? Account
              : Opportunity;
      rec = await (Model as typeof Lead).findOne(filter).select("_id").lean();
    }
    return rec ? "ok" : "notFound";
  }

  if (entityType === "Activity") {
    const doc = await Activity.findById(id).select("relatedType relatedId").lean();
    if (!doc) return "notFound";
    return checkRecordAccess(user, doc.relatedType, String(doc.relatedId), depth + 1);
  }

  if (entityType === "Note") {
    const doc = await Note.findById(id).select("relatedType relatedId").lean();
    if (!doc) return "notFound";
    return checkRecordAccess(user, doc.relatedType, String(doc.relatedId), depth + 1);
  }

  if (entityType === "Approval") {
    const doc = await Approval.findById(id).select("requestedById approverId").lean();
    if (!doc) return "notFound";
    if (String(doc.requestedById) === user.userId || String(doc.approverId) === user.userId) {
      return "ok";
    }
    if (!can(user.permissions, "approval", "view")) return "notFound";
    const scope = scopeFor(user.permissions, "approval") ?? "own";
    if (scope === "all") return "ok";
    if (scope === "team") {
      const ids = (await teamMemberIds(user)).map(String);
      if (ids.includes(String(doc.requestedById)) || ids.includes(String(doc.approverId))) {
        return "ok";
      }
    }
    return "notFound";
  }

  return "notFound";
}

/** Boolean convenience for callers that treat every denial the same way. */
export async function canViewRecord(
  user: SessionUser,
  entityType: string,
  entityId: string,
): Promise<boolean> {
  return (await checkRecordAccess(user, entityType, entityId)) === "ok";
}
