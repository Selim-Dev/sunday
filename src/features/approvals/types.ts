import type { ApprovalStatus, ApprovalType } from "@/lib/enums";

export type Ref = { id: string; name: string } | null;

export type ApprovalDTO = {
  id: string;
  type: ApprovalType;
  relatedType: string;
  relatedId: string;
  relatedName?: string;
  status: ApprovalStatus;
  amount?: number;
  requestComment?: string;
  approvalComment?: string;
  requestedBy: Ref;
  approver: Ref;
  submittedAt?: string;
  decisionAt?: string;
  createdAt: string;
};

export type ApprovalListResult = { rows: ApprovalDTO[]; total: number };
export type ApprovalTab = "pending" | "submitted" | "all";

export type GovernanceStatus = "notRequired" | "needed" | "pending" | "approved" | "rejected";

export type GovernanceStateDTO = {
  rule: "winLoss" | "leadConversion";
  required: boolean;
  exempt: boolean;
  status: GovernanceStatus;
  threshold?: number;
  estimatedValue?: number;
  approvedAmount?: number;
  approvalId?: string;
  approverName?: string;
  suggestedApproverId?: string;
  suggestedApproverName?: string;
};
