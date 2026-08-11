import "server-only";
import { cache } from "react";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { ActionError } from "@/lib/errors";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import type { RoleKey } from "@/config/rbac.config";
import { teamMemberIds } from "@/server/guard";
import { getEffectivePermissions } from "@/server/rbac-overrides";
import { Setting } from "@/features/admin/model/setting.model";
import { Approval } from "@/features/approvals/model/approval.model";
import { User } from "@/features/auth/model/user.model";
import { Role } from "@/features/auth/model/role.model";
import {
  APPROVAL_GATE_KEY,
  type ApprovalGatePayload,
  type ApprovalGateReason,
} from "@/features/approvals/gate";
import type { GovernanceStateDTO } from "@/features/approvals/types";

/** Admin-editable governance rules live in a single Setting doc (same model as RBAC/labels). */
export const APPROVAL_RULES_KEY = "approval.rules";

export type ApprovalRules = {
  winLoss: { enabled: boolean; threshold: number };
  leadConversion: { enabled: boolean };
};

export const DEFAULT_APPROVAL_RULES: ApprovalRules = {
  winLoss: { enabled: false, threshold: 0 },
  leadConversion: { enabled: false },
};

/** Request-scoped memoized read; rule edits apply on the next request, like RBAC overrides. */
export const getApprovalRules = cache(async (): Promise<ApprovalRules> => {
  await connectDb();
  const doc = await Setting.findOne({ key: APPROVAL_RULES_KEY }).lean();
  const v = (doc?.value ?? {}) as Partial<ApprovalRules>;
  return {
    winLoss: {
      enabled: Boolean(v.winLoss?.enabled),
      threshold: Number(v.winLoss?.threshold ?? DEFAULT_APPROVAL_RULES.winLoss.threshold),
    },
    leadConversion: { enabled: Boolean(v.leadConversion?.enabled) },
  };
});

export type GateSubject =
  | { kind: "winLoss"; recordId: string; estimatedValue: number; ownerId: unknown }
  | { kind: "leadConversion"; recordId: string; ownerId: unknown };

/**
 * Approvers are exempt from the gate for records they could approve, mirroring
 * `guard()` scope semantics; the admin role always bypasses.
 */
async function isExempt(user: SessionUser, ownerId: unknown): Promise<boolean> {
  if (user.roleKey === "admin") return true;
  if (!can(user.permissions, "approval", "approve")) return false;
  const scope = scopeFor(user.permissions, "approval") ?? "own";
  if (scope === "all") return true;
  if (scope === "own") return String(ownerId) === user.userId;
  return (await teamMemberIds(user)).map(String).includes(String(ownerId));
}

function gateQuery(subject: GateSubject) {
  return {
    type: subject.kind === "winLoss" ? ("opportunityWonLost" as const) : ("leadConversion" as const),
    relatedType: subject.kind === "winLoss" ? ("Opportunity" as const) : ("Lead" as const),
    relatedId: new Types.ObjectId(subject.recordId),
  };
}

/** Filter for an approval that satisfies the gate — winLoss must cover the current value. */
function satisfyingQuery(subject: GateSubject) {
  return {
    ...gateQuery(subject),
    status: "approved" as const,
    decisionAt: { $ne: null },
    ...(subject.kind === "winLoss"
      ? { amount: { $ne: null, $gte: subject.estimatedValue } }
      : {}),
  };
}

/**
 * Suggested approver: the requester's active manager — provided their role can
 * actually decide approvals — else the oldest active admin.
 */
async function resolveDefaultApprover(
  user: SessionUser,
): Promise<{ id: string; name: string } | null> {
  if (user.managerId) {
    const manager = await User.findOne({ _id: user.managerId, isActive: true })
      .select("name roleId")
      .populate<{ roleId: { key: string } | null }>("roleId", "key")
      .lean();
    const roleKey = manager?.roleId?.key as RoleKey | undefined;
    if (manager && roleKey) {
      const perms = await getEffectivePermissions(roleKey);
      if (roleKey === "admin" || can(perms, "approval", "approve")) {
        return { id: String(manager._id), name: manager.name };
      }
    }
  }
  const adminRole = await Role.findOne({ key: "admin" }).select("_id").lean();
  if (!adminRole) return null;
  const admin = await User.findOne({ roleId: adminRole._id, isActive: true })
    .sort({ createdAt: 1 })
    .select("name")
    .lean();
  return admin ? { id: String(admin._id), name: admin.name } : null;
}

/** Does the configured rule cover this record at all (exemption not considered)? */
function ruleApplies(rules: ApprovalRules, subject: GateSubject): boolean {
  if (subject.kind === "winLoss") {
    return rules.winLoss.enabled && subject.estimatedValue >= rules.winLoss.threshold;
  }
  return rules.leadConversion.enabled;
}

/** True when the rule applies to this record AND the caller is not exempt. */
export async function requiresApproval(user: SessionUser, subject: GateSubject): Promise<boolean> {
  if (!ruleApplies(await getApprovalRules(), subject)) return false;
  return !(await isExempt(user, subject.ownerId));
}

/** No-op when the gate is not required or already satisfied; otherwise throws the gate error. */
export async function assertApproved(user: SessionUser, subject: GateSubject): Promise<void> {
  const rules = await getApprovalRules();
  if (!ruleApplies(rules, subject)) return;
  if (await isExempt(user, subject.ownerId)) return;
  if (await Approval.exists(satisfyingQuery(subject))) return;

  const latest = await Approval.findOne(gateQuery(subject))
    .sort({ createdAt: -1 })
    .select("status amount decisionAt")
    .lean<{ _id: Types.ObjectId; status: string; amount?: number | null }>();

  let reason: ApprovalGateReason = "none";
  if (latest?.status === "submitted") reason = "pending";
  else if (latest?.status === "rejected") reason = "rejected";
  else if (latest?.status === "approved" && subject.kind === "winLoss")
    reason = "approvedBelowAmount";

  const approver = reason === "pending" ? null : await resolveDefaultApprover(user);

  const payload: ApprovalGatePayload = {
    rule: subject.kind,
    approvalType: subject.kind === "winLoss" ? "opportunityWonLost" : "leadConversion",
    relatedType: subject.kind === "winLoss" ? "Opportunity" : "Lead",
    relatedId: subject.recordId,
    reason,
    ...(subject.kind === "winLoss"
      ? { threshold: rules.winLoss.threshold, estimatedValue: subject.estimatedValue }
      : {}),
    ...(reason === "approvedBelowAmount" ? { approvedAmount: latest?.amount ?? 0 } : {}),
    ...(reason === "pending" && latest ? { pendingApprovalId: String(latest._id) } : {}),
    ...(approver
      ? { suggestedApproverId: approver.id, suggestedApproverName: approver.name }
      : {}),
  };

  throw new ActionError("Approval required", {
    status: 403,
    fieldErrors: { [APPROVAL_GATE_KEY]: [JSON.stringify(payload)] },
  });
}

type LeanApproval = {
  _id: Types.ObjectId;
  status: string;
  amount?: number | null;
  approverId?: { name?: string } | null;
};

/** Record-level governance snapshot for detail pages (exemption reported, not applied). */
export async function getGovernanceState(
  user: SessionUser,
  subject: GateSubject,
): Promise<GovernanceStateDTO> {
  const rules = await getApprovalRules();
  const required =
    subject.kind === "winLoss"
      ? rules.winLoss.enabled && subject.estimatedValue >= rules.winLoss.threshold
      : rules.leadConversion.enabled;
  const exempt = await isExempt(user, subject.ownerId);

  const base: GovernanceStateDTO = {
    rule: subject.kind,
    required,
    exempt,
    status: "notRequired",
    ...(subject.kind === "winLoss"
      ? { threshold: rules.winLoss.threshold, estimatedValue: subject.estimatedValue }
      : {}),
  };
  if (!required) return base;

  const [satisfying, latest] = await Promise.all([
    Approval.findOne(satisfyingQuery(subject))
      .sort({ createdAt: -1 })
      .select("status amount approverId")
      .populate("approverId", "name")
      .lean<LeanApproval>(),
    Approval.findOne(gateQuery(subject))
      .sort({ createdAt: -1 })
      .select("status amount approverId")
      .populate("approverId", "name")
      .lean<LeanApproval>(),
  ]);
  if (satisfying) {
    return {
      ...base,
      status: "approved",
      approvalId: String(satisfying._id),
      approvedAmount: satisfying.amount ?? undefined,
      approverName: satisfying.approverId?.name,
    };
  }
  if (latest?.status === "submitted") {
    return {
      ...base,
      status: "pending",
      approvalId: String(latest._id),
      approverName: latest.approverId?.name,
    };
  }

  const approver = await resolveDefaultApprover(user);
  return {
    ...base,
    status: latest?.status === "rejected" ? "rejected" : "needed",
    ...(latest?.status === "approved" ? { approvedAmount: latest.amount ?? 0 } : {}),
    ...(approver
      ? { suggestedApproverId: approver.id, suggestedApproverName: approver.name }
      : {}),
  };
}
