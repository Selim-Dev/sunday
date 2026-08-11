import "server-only";
import { Types } from "mongoose";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import type { ModuleKey } from "@/config/rbac.config";
import { teamMemberIds } from "@/server/guard";
import { serializeDoc } from "@/lib/serialize";
import { Task } from "@/features/tasks/model/task.model";
import { Lead } from "@/features/leads/model/lead.model";
import { Opportunity } from "@/features/opportunities/model/opportunity.model";
import { Approval } from "@/features/approvals/model/approval.model";
import "@/features/auth/model/user.model";
import "@/features/accounts/model/account.model";
import type { AgendaScope } from "@/features/my-work/constants";
import type { AgendaItemDTO, Ref } from "@/features/my-work/types";

// All agenda window math runs in the SERVER timezone, consistent with the
// existing listTasks dueToday/overdue buckets. Clients in other timezones may
// see day-boundary skew — accepted trade-off, documented here.

const SOURCE_LIMIT = 200;

type Window = { from: Date; to: Date };
type RawDoc = Record<string, unknown> & { id: string };

export type SourceCtx = {
  user: SessionUser;
  scope: AgendaScope;
  teamIds: Types.ObjectId[] | null;
};

/** One teamMemberIds() lookup shared across all sources (avoids 3 duplicate User queries). */
export async function resolveCtx(user: SessionUser, scope: AgendaScope): Promise<SourceCtx> {
  return { user, scope, teamIds: scope === "team" ? await teamMemberIds(user) : null };
}

/**
 * Actor filter honoring RBAC, same semantics as taskVisibleFilter/scopeFilter:
 * "team" degrades to me for any module whose scope is "own".
 */
function actorFilter(
  ctx: SourceCtx,
  module: ModuleKey,
  field: "assignedToId" | "ownerId",
): Record<string, unknown> {
  const rbacScope = scopeFor(ctx.user.permissions, module) ?? "own";
  if (ctx.scope === "team" && rbacScope !== "own" && ctx.teamIds) {
    return { [field]: { $in: ctx.teamIds } };
  }
  return { [field]: new Types.ObjectId(ctx.user.userId) };
}

function asRef(value: unknown): Ref {
  if (value && typeof value === "object" && "name" in value) {
    const v = value as { id?: unknown; name?: unknown };
    if (typeof v.id === "string" && typeof v.name === "string") return { id: v.id, name: v.name };
  }
  return null;
}

const asIso = (value: unknown): string | null => (typeof value === "string" ? value : null);

export async function fetchTaskItems(
  ctx: SourceCtx,
  opts: { includeDone: boolean; window?: Window },
): Promise<AgendaItemDTO[]> {
  if (!can(ctx.user.permissions, "task", "view")) return [];
  const filter: Record<string, unknown> = {
    isDeleted: false,
    ...actorFilter(ctx, "task", "assignedToId"),
    ...(opts.includeDone ? {} : { status: { $nin: ["completed", "cancelled"] } }),
    ...(opts.window ? { dueDate: { $gte: opts.window.from, $lte: opts.window.to } } : {}),
  };
  const docs = await Task.find(filter)
    .select("title dueDate status priority assignedToId relatedType")
    .populate("assignedToId", "name")
    .sort({ dueDate: 1 })
    .limit(SOURCE_LIMIT)
    .lean();
  return docs.map((doc) => {
    const raw = serializeDoc<RawDoc>(doc);
    const status = String(raw.status);
    const done = status === "completed" || status === "cancelled";
    return {
      id: raw.id,
      key: `task:${raw.id}`,
      kind: "task" as const,
      title: String(raw.title),
      href: `/tasks/${raw.id}`,
      date: asIso(raw.dueDate),
      status,
      statusEntity: "task" as const,
      priority: asIso(raw.priority),
      relatedLabel: asIso(raw.relatedType),
      owner: asRef(raw.assignedToId),
      done,
      draggable: !done,
    };
  });
}

export async function fetchFollowUpItems(
  ctx: SourceCtx,
  opts: { window?: Window } = {},
): Promise<AgendaItemDTO[]> {
  if (!can(ctx.user.permissions, "lead", "view")) return [];
  const filter: Record<string, unknown> = {
    isDeleted: false,
    ...actorFilter(ctx, "lead", "ownerId"),
    nextFollowUpAt: opts.window ? { $gte: opts.window.from, $lte: opts.window.to } : { $ne: null },
    status: { $nin: ["converted", "lost", "unqualified"] },
  };
  const docs = await Lead.find(filter)
    .select("name companyName nextFollowUpAt status priority ownerId")
    .populate("ownerId", "name")
    .sort({ nextFollowUpAt: 1 })
    .limit(SOURCE_LIMIT)
    .lean();
  return docs.map((doc) => {
    const raw = serializeDoc<RawDoc>(doc);
    return {
      id: raw.id,
      key: `followUp:${raw.id}`,
      kind: "followUp" as const,
      title: String(raw.name),
      href: `/leads/${raw.id}`,
      date: asIso(raw.nextFollowUpAt),
      status: String(raw.status),
      statusEntity: "lead" as const,
      priority: asIso(raw.priority),
      relatedLabel: asIso(raw.companyName),
      owner: asRef(raw.ownerId),
      done: false,
      draggable: true,
    };
  });
}

/** Approvals awaiting the user's decision — My Work only, always approverId = me. */
export async function fetchApprovalItems(user: SessionUser): Promise<AgendaItemDTO[]> {
  if (!can(user.permissions, "approval", "view")) return [];
  const docs = await Approval.find({
    approverId: new Types.ObjectId(user.userId),
    status: "submitted",
  })
    .select("type relatedType relatedId relatedName status submittedAt requestedById")
    .populate("requestedById", "name")
    .sort({ submittedAt: 1 })
    .limit(SOURCE_LIMIT)
    .lean();
  return docs.map((doc) => {
    const raw = serializeDoc<RawDoc>(doc);
    const type = String(raw.type);
    return {
      id: raw.id,
      key: `approval:${raw.id}`,
      kind: "approval" as const,
      title: asIso(raw.relatedName) || type,
      href: `/approvals/${raw.id}`,
      // A pending approval has no deadline — dating it by submittedAt would drop
      // every not-yet-decided request into the red "Overdue" band. Leave it undated
      // so it lands in "noDate" ("awaiting your decision") instead.
      date: null,
      status: String(raw.status),
      statusEntity: "approval" as const,
      priority: null,
      relatedLabel: type,
      owner: asRef(raw.requestedById),
      done: false,
      draggable: false,
    };
  });
}

/** Open opportunities by expected close date — Calendar only. */
export async function fetchOpportunityItems(
  ctx: SourceCtx,
  opts: { window: Window },
): Promise<AgendaItemDTO[]> {
  if (!can(ctx.user.permissions, "opportunity", "view")) return [];
  const filter: Record<string, unknown> = {
    isDeleted: false,
    ...actorFilter(ctx, "opportunity", "ownerId"),
    stage: { $nin: ["won", "lost"] },
    expectedCloseDate: { $gte: opts.window.from, $lte: opts.window.to },
  };
  const docs = await Opportunity.find(filter)
    .select("name stage expectedCloseDate priority ownerId accountId")
    .populate("ownerId", "name")
    .populate("accountId", "name")
    .sort({ expectedCloseDate: 1 })
    .limit(SOURCE_LIMIT)
    .lean();
  return docs.map((doc) => {
    const raw = serializeDoc<RawDoc>(doc);
    return {
      id: raw.id,
      key: `opportunity:${raw.id}`,
      kind: "opportunity" as const,
      title: String(raw.name),
      href: `/opportunities/${raw.id}`,
      date: asIso(raw.expectedCloseDate),
      status: String(raw.stage),
      statusEntity: "opportunity" as const,
      priority: asIso(raw.priority),
      relatedLabel: asRef(raw.accountId)?.name ?? null,
      owner: asRef(raw.ownerId),
      done: false,
      draggable: true,
    };
  });
}
