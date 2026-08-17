import { z } from "zod";
import {
  CONTACT_STATUSES,
  CONTACT_TYPES,
  INFLUENCE_LEVELS,
  PREFERRED_CONTACT_METHODS,
  RELATIONSHIP_STRENGTHS,
} from "@/lib/enums";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const fields = {
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.union([z.string().trim().email("Enter a valid email"), z.literal("")]).optional(),
  mobile: z.string().trim().optional(),
  accountId: objectId.optional(),
  // Typed by hand when the company has no Account record yet.
  companyName: z.string().trim().max(160, "Company name is too long").optional(),
  jobTitle: z.string().trim().optional(),
  department: z.string().trim().optional(),
  officePhone: z.string().trim().optional(),
  city: z.string().trim().optional(),
  country: z.string().trim().optional(),
  contactType: z.enum(CONTACT_TYPES).optional(),
  status: z.enum(CONTACT_STATUSES).default("active"),
  decisionRole: z.string().trim().optional(),
  influenceLevel: z.enum(INFLUENCE_LEVELS).optional(),
  relationshipStrength: z.enum(RELATIONSHIP_STRENGTHS).optional(),
  preferredContactMethod: z.enum(PREFERRED_CONTACT_METHODS).optional(),
  notes: z.string().trim().optional(),
  ownerId: objectId.optional(),
};

export const createContactSchema = z
  .object(fields)
  .refine((d) => Boolean(d.email) || Boolean(d.mobile), {
    message: "Either email or mobile is required",
    path: ["email"],
  });
export type CreateContactInput = z.infer<typeof createContactSchema>;

export const updateContactSchema = z.object({
  id: objectId,
  patch: z.object(fields).partial(),
});

export const changeContactStatusSchema = z.object({
  id: objectId,
  status: z.enum(CONTACT_STATUSES),
});

export const assignContactSchema = z.object({
  id: objectId,
  ownerId: objectId,
});

export const deleteContactSchema = z.object({ id: objectId });

export const bulkContactSchema = z.object({
  ids: z.array(objectId).min(1).max(500),
  action: z.enum(["status", "owner", "archive"]),
  status: z.enum(CONTACT_STATUSES).optional(),
  ownerId: objectId.optional(),
});
