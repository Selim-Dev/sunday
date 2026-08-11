import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { can, scopeFor, type SessionUser } from "@/lib/rbac";
import { teamMemberIds } from "@/server/guard";
import { Approval } from "@/features/approvals/model/approval.model";
import "@/features/auth/model/user.model";
import type { ApprovalDTO, ApprovalListResult, ApprovalTab } from "@/features/approvals/types";

type RawApproval = Record<string, unknown> & {
  requestedById?: { id: string; name: string } | string | null;
  approverId?: { id: string; name: string } | string | null;
};

function toDTO(raw: RawApproval): ApprovalDTO {
  const requestedBy =
    raw.requestedById && typeof raw.requestedById === "object"
      ? (raw.requestedById as { id: string; name: string })
      : null;
  const approver =
    raw.approverId && typeof raw.approverId === "object"
      ? (raw.approverId as { id: string; name: string })
      : null;
  return { ...(raw as unknown as ApprovalDTO), requestedBy, approver };
}

export async function listApprovals(
  user: SessionUser,
  opts: { tab: ApprovalTab; page?: number; pageSize?: number },
): Promise<ApprovalListResult> {
  await connectDb();
  const page = Math.max(1, Math.trunc(opts.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Math.trunc(opts.pageSize ?? 40) || 40));
  const me = new Types.ObjectId(user.userId);

  let filter: Record<string, unknown> = {};
  if (opts.tab === "pending") filter = { approverId: me, status: "submitted" };
  else if (opts.tab === "submitted") filter = { requestedById: me };
  else {
    // "all" — managers/admins; scope to team or all
    const scope = scopeFor(user.permissions, "approval") ?? "own";
    if (scope === "team") {
      const ids = await teamMemberIds(user);
      filter = { $or: [{ requestedById: { $in: ids } }, { approverId: { $in: ids } }] };
    } else if (scope !== "all") {
      filter = { $or: [{ requestedById: me }, { approverId: me }] };
    }
  }

  const [docs, total] = await Promise.all([
    Approval.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate("requestedById", "name")
      .populate("approverId", "name")
      .lean(),
    Approval.countDocuments(filter),
  ]);

  return { rows: docs.map((d) => toDTO(serializeDoc<RawApproval>(d))), total };
}

export async function getApprovalById(user: SessionUser, id: string): Promise<ApprovalDTO | null> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) return null;
  const doc = await Approval.findById(id)
    .populate("requestedById", "name")
    .populate("approverId", "name")
    .lean();
  if (!doc) return null;
  // Visible if requester, approver, or has team/all approval scope.
  const isParty = String(doc.requestedById?._id ?? doc.requestedById) === user.userId ||
    String(doc.approverId?._id ?? doc.approverId) === user.userId;
  const scope = scopeFor(user.permissions, "approval");
  if (!isParty && scope !== "all" && scope !== "team") {
    if (!can(user.permissions, "approval", "approve")) return null;
  }
  return toDTO(serializeDoc<RawApproval>(doc));
}

/** Count of approvals awaiting the current user's decision (for badges). */
export async function pendingApprovalCount(user: SessionUser): Promise<number> {
  await connectDb();
  return Approval.countDocuments({ approverId: new Types.ObjectId(user.userId), status: "submitted" });
}
