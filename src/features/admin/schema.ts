import { z } from "zod";
import { ROLE_KEYS, MODULES, PERMISSION_ACTIONS, ACCESS_SCOPES } from "@/config/rbac.config";
import { LOCALES } from "@/lib/i18n/config";
import { CURRENCIES, DATE_FORMATS, TIMEZONES } from "@/config/org";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const passwordPolicy = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Enter a valid email"),
  password: passwordPolicy,
  roleKey: z.enum(ROLE_KEYS),
  title: z.string().trim().optional(),
  managerId: objectId.optional(),
  locale: z.enum(LOCALES).default("en"),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  id: objectId,
  patch: z.object({
    name: z.string().trim().min(1).optional(),
    roleKey: z.enum(ROLE_KEYS).optional(),
    title: z.string().trim().optional(),
    managerId: objectId.optional(),
    locale: z.enum(LOCALES).optional(),
  }),
});

export const setActiveSchema = z.object({ id: objectId, isActive: z.boolean() });
export const resetPasswordSchema = z.object({ id: objectId, password: passwordPolicy });

export const updateRolePermissionsSchema = z.object({
  roleKey: z.enum(ROLE_KEYS),
  permissions: z.record(
    z.enum(MODULES),
    z.object({
      actions: z.array(z.enum(PERMISSION_ACTIONS)),
      scope: z.enum(ACCESS_SCOPES),
    }),
  ),
});

export const LABEL_GROUPS = {
  "lead.status": "lead",
  "opportunity.stage": "opportunity",
  "contact.status": "contact",
  "account.status": "account",
} as const;
export type LabelGroup = keyof typeof LABEL_GROUPS;

export const updateLabelOverridesSchema = z.object({
  group: z.enum(["lead.status", "opportunity.stage", "contact.status", "account.status"]),
  labels: z.record(z.string(), z.string().trim().max(60)),
});

export const updateApprovalRulesSchema = z.object({
  winLoss: z.object({
    enabled: z.boolean(),
    threshold: z.coerce.number().min(0, "Must be 0 or more").max(1_000_000_000),
  }),
  leadConversion: z.object({ enabled: z.boolean() }),
});
export type UpdateApprovalRulesInput = z.infer<typeof updateApprovalRulesSchema>;

export const updateOrgProfileSchema = z
  .object({
    name: z.string().trim().min(1, "Organization name is required").max(80),
    currency: z.enum(CURRENCIES),
    timezone: z.enum(TIMEZONES),
    dateFormat: z.enum(DATE_FORMATS),
    fiscalYearStartMonth: z.coerce.number().int().min(1).max(12),
    businessHoursStart: z.coerce.number().int().min(0).max(23),
    // 24 = midnight, so a 9→24 (until end of day) window is valid.
    businessHoursEnd: z.coerce.number().int().min(1).max(24),
  })
  .refine((d) => d.businessHoursEnd > d.businessHoursStart, {
    path: ["businessHoursEnd"],
    message: "End must be after start",
  });
export type UpdateOrgProfileInput = z.infer<typeof updateOrgProfileSchema>;
