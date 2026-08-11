import { ActionFailure } from "@/lib/errors";

/**
 * Client-safe contract for the deal-governance approval gate. The server throws an
 * ActionError whose fieldErrors carry a JSON payload under APPROVAL_GATE_KEY; the
 * client parses it back with the helpers below to drive the gate dialog.
 */
export const APPROVAL_GATE_KEY = "approvalRequired";

export type ApprovalGateReason = "none" | "pending" | "rejected" | "approvedBelowAmount";

export type ApprovalGatePayload = {
  rule: "winLoss" | "leadConversion";
  approvalType: "opportunityWonLost" | "leadConversion";
  relatedType: "Opportunity" | "Lead";
  relatedId: string;
  reason: ApprovalGateReason;
  threshold?: number;
  estimatedValue?: number;
  approvedAmount?: number;
  pendingApprovalId?: string;
  suggestedApproverId?: string;
  suggestedApproverName?: string;
};

export function parseApprovalGate(
  fieldErrors?: Record<string, string[]>,
): ApprovalGatePayload | null {
  const raw = fieldErrors?.[APPROVAL_GATE_KEY]?.[0];
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ApprovalGatePayload;
  } catch {
    return null;
  }
}

export function gateFromError(e: unknown): ApprovalGatePayload | null {
  return e instanceof ActionFailure ? parseApprovalGate(e.fieldErrors) : null;
}
