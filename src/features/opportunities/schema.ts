import { z } from "zod";
import { OPPORTUNITY_SOURCES, OPPORTUNITY_STAGES, PRIORITIES } from "@/lib/enums";
import { optionalNumber, requiredNumber } from "@/lib/zod-fields";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const fields = {
  name: z.string().trim().min(1, "Opportunity name is required"),
  accountId: objectId,
  stage: z.enum(OPPORTUNITY_STAGES).default("newOpportunity"),
  estimatedValue: requiredNumber("Estimated value is required", (n) => n.min(0)),
  expectedCloseDate: z.string().min(1, "Expected close date is required"),
  relatedContactId: objectId.optional(),
  probability: optionalNumber((n) => n.min(0).max(100)),
  source: z.enum(OPPORTUNITY_SOURCES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  description: z.string().trim().optional(),
  nextStep: z.string().trim().optional(),
  ownerId: objectId.optional(),
};

export const createOpportunitySchema = z.object(fields);
export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;

export const updateOpportunitySchema = z.object({
  id: objectId,
  patch: z.object(fields).partial(),
});

export const moveStageSchema = z.object({
  id: objectId,
  stage: z.enum(OPPORTUNITY_STAGES),
});

export const assignOpportunitySchema = z.object({
  id: objectId,
  ownerId: objectId,
});

export const markWonSchema = z.object({ id: objectId });

export const markLostSchema = z.object({
  id: objectId,
  lostReason: z.string().trim().min(1, "Lost reason is required"),
});

export const deleteOpportunitySchema = z.object({ id: objectId });

export const bulkOpportunitySchema = z.object({
  ids: z.array(objectId).min(1).max(500),
  action: z.enum(["stage", "owner", "archive"]),
  stage: z.enum(OPPORTUNITY_STAGES).optional(),
  ownerId: objectId.optional(),
});
