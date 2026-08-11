import { z } from "zod";
import { LOCALES } from "@/lib/i18n/config";
import { FORM_FIELD_KEYS, LEAD_FORM_SLUG_REGEX } from "./constants";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const formFieldConfigSchema = z.object({
  key: z.enum(FORM_FIELD_KEYS),
  label: z.string().trim().max(60).optional(),
  required: z.boolean().default(false),
  order: z.number().int().min(0).max(50),
});

export const leadFormBaseSchema = z
  .object({
    name: z.string().trim().min(1, "Form name is required").max(80),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(LEAD_FORM_SLUG_REGEX, "Use 3–60 lowercase letters, numbers or dashes"),
    title: z.string().trim().min(1, "Public title is required").max(120),
    description: z.string().trim().max(500).optional(),
    locale: z.enum(LOCALES),
    isActive: z.boolean().default(true),
    assignToId: objectId,
    fields: z.array(formFieldConfigSchema).min(1).max(FORM_FIELD_KEYS.length),
  })
  .superRefine((d, ctx) => {
    const keys = d.fields.map((f) => f.key);
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: "custom", path: ["fields"], message: "Duplicate fields" });
    }
    if (!d.fields.some((f) => (f.key === "email" || f.key === "mobile") && f.required)) {
      ctx.addIssue({
        code: "custom",
        path: ["fields"],
        message: "At least one of Email or Mobile must be included and required",
      });
    }
  });

export const createLeadFormSchema = leadFormBaseSchema;
export type CreateLeadFormInput = z.infer<typeof createLeadFormSchema>;

// Full replace — the builder always submits the whole config (the fields array
// is not sensibly patchable).
export const updateLeadFormSchema = z.object({ id: objectId, patch: leadFormBaseSchema });

export const toggleLeadFormSchema = z.object({ id: objectId, isActive: z.boolean() });

export const deleteLeadFormSchema = z.object({ id: objectId });
