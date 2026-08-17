import { z } from "zod";
import {
  INTEREST_LEVELS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  PRIORITIES,
} from "@/lib/enums";
import { optionalNumber } from "@/lib/zod-fields";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const leadBaseSchema = z
  .object({
    name: z.string().trim().min(1, "Lead name is required"),
    companyName: z.string().trim().min(1, "Company name is required"),
    contactPerson: z.string().trim().min(1, "Contact person is required"),
    email: z.union([z.string().trim().email("Enter a valid email"), z.literal("")]).optional(),
    mobile: z.string().trim().optional(),
    status: z.enum(LEAD_STATUSES).default("new"),
    source: z.enum(LEAD_SOURCES),
    /** Free-text detail captured only when `source` is "other". */
    sourceOther: z.string().trim().max(120).optional(),
    /** Who handed this lead over — captured only while `status` is "assigned". */
    assignedById: objectId.optional(),
    ownerId: objectId.optional(),

    jobTitle: z.string().trim().optional(),
    city: z.string().trim().optional(),
    country: z.string().trim().optional(),
    industry: z.string().trim().optional(),
    priority: z.enum(PRIORITIES).optional(),
    estimatedValue: optionalNumber((n) => n.min(0)),
    expectedRequirement: z.string().trim().optional(),
    nextFollowUpAt: z.string().optional(),
    interestLevel: z.enum(INTEREST_LEVELS).optional(),
    qualificationNotes: z.string().trim().optional(),
  })
  .refine((d) => Boolean(d.email) || Boolean(d.mobile), {
    message: "Either email or mobile is required",
    path: ["email"],
  })
  .refine((d) => d.source !== "other" || Boolean(d.sourceOther), {
    message: "Please specify the source",
    path: ["sourceOther"],
  })
  .refine((d) => d.status !== "assigned" || Boolean(d.assignedById), {
    message: "Please choose who assigned this lead",
    path: ["assignedById"],
  });

export const createLeadSchema = leadBaseSchema;
export type CreateLeadInput = z.infer<typeof createLeadSchema>;

export const updateLeadSchema = z.object({
  id: objectId,
  patch: z
    .object({
      name: z.string().trim().min(1).optional(),
      companyName: z.string().trim().min(1).optional(),
      contactPerson: z.string().trim().min(1).optional(),
      email: z.union([z.string().trim().email(), z.literal("")]).optional(),
      mobile: z.string().trim().optional(),
      source: z.enum(LEAD_SOURCES).optional(),
      sourceOther: z.string().trim().max(120).optional(),
      assignedById: objectId.optional(),
      jobTitle: z.string().trim().optional(),
      city: z.string().trim().optional(),
      country: z.string().trim().optional(),
      industry: z.string().trim().optional(),
      priority: z.enum(PRIORITIES).optional(),
      estimatedValue: optionalNumber((n) => n.min(0)),
      expectedRequirement: z.string().trim().optional(),
      nextFollowUpAt: z.string().optional(),
      interestLevel: z.enum(INTEREST_LEVELS).optional(),
      qualificationNotes: z.string().trim().optional(),
    })
    .partial(),
});

export const changeLeadStatusSchema = z.object({
  id: objectId,
  status: z.enum(LEAD_STATUSES),
});

export const assignLeadSchema = z.object({
  id: objectId,
  ownerId: objectId,
});

export const deleteLeadSchema = z.object({ id: objectId });

export const bulkLeadSchema = z.object({
  ids: z.array(objectId).min(1).max(500),
  action: z.enum(["status", "owner", "archive"]),
  status: z.enum(LEAD_STATUSES).optional(),
  ownerId: objectId.optional(),
});

export const convertLeadSchema = z.object({
  id: objectId,
  account: z.object({
    mode: z.enum(["create", "link"]),
    existingId: objectId.optional(),
    name: z.string().trim().optional(),
  }),
  contact: z.object({
    mode: z.enum(["create", "link"]),
    existingId: objectId.optional(),
    firstName: z.string().trim().optional(),
    lastName: z.string().trim().optional(),
  }),
  opportunity: z.object({
    create: z.boolean().default(true),
    name: z.string().trim().optional(),
    estimatedValue: optionalNumber((n) => n.min(0)),
    expectedCloseDate: z.string().optional(),
  }),
});
export type ConvertLeadInput = z.infer<typeof convertLeadSchema>;
