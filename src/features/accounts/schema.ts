import { z } from "zod";
import { ACCOUNT_STATUSES, PRIORITIES } from "@/lib/enums";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const accountFields = {
  name: z.string().trim().min(1, "Account name is required"),
  status: z.enum(ACCOUNT_STATUSES).default("prospect"),
  industry: z.string().trim().optional(),
  city: z.string().trim().optional(),
  country: z.string().trim().optional(),
  website: z.string().trim().optional(),
  mainPhone: z.string().trim().optional(),
  mainEmail: z.union([z.string().trim().email("Enter a valid email"), z.literal("")]).optional(),
  priority: z.enum(PRIORITIES).optional(),
  notes: z.string().trim().optional(),
  ownerId: objectId.optional(),
};

export const createAccountSchema = z.object(accountFields);
export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export const updateAccountSchema = z.object({
  id: objectId,
  patch: z.object(accountFields).partial(),
});

export const changeAccountStatusSchema = z.object({
  id: objectId,
  status: z.enum(ACCOUNT_STATUSES),
});

export const assignAccountSchema = z.object({
  id: objectId,
  ownerId: objectId,
});

export const deleteAccountSchema = z.object({ id: objectId });

export const bulkAccountSchema = z.object({
  ids: z.array(objectId).min(1).max(500),
  action: z.enum(["status", "owner", "archive"]),
  status: z.enum(ACCOUNT_STATUSES).optional(),
  ownerId: objectId.optional(),
});
