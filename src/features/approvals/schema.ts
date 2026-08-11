import { z } from "zod";
import { APPROVAL_TYPES } from "@/lib/enums";
import { optionalNumber } from "@/lib/zod-fields";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createApprovalSchema = z
  .object({
    type: z.enum(APPROVAL_TYPES),
    relatedType: z.enum(["Lead", "Opportunity"]),
    relatedId: objectId,
    approverId: objectId,
    amount: optionalNumber((n) => n.min(0)),
    requestComment: z.string().trim().optional(),
  })
  // The win/loss gate only accepts approvals whose amount covers the deal value,
  // so an amount-less opportunityWonLost approval could never satisfy it.
  .refine((v) => v.type !== "opportunityWonLost" || v.amount != null, {
    path: ["amount"],
    message: "Amount is required for win/loss approvals",
  })
  // Keep type and record coherent: only leadConversion targets a Lead; every other
  // approval type is an opportunity-stage gate. An incoherent pair (e.g. a win/loss
  // approval against a Lead) can never be consumed by any governance gate.
  .refine(
    (v) => (v.type === "leadConversion" ? v.relatedType === "Lead" : v.relatedType === "Opportunity"),
    { path: ["relatedType"], message: "This approval type doesn't apply to the selected record type" },
  );
export type CreateApprovalInput = z.infer<typeof createApprovalSchema>;

export const decideApprovalSchema = z.object({
  id: objectId,
  decision: z.enum(["approved", "rejected"]),
  comment: z.string().trim().optional(),
});

export const cancelApprovalSchema = z.object({ id: objectId });
