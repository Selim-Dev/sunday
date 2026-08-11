import { z } from "zod";
import {
  MAX_ESTIMATED_VALUE,
  MAX_FIELD_LEN,
  MAX_TEXTAREA_LEN,
  type FormFieldKey,
} from "./constants";

// Client-safe derived zod schema, shared by the public form (instant validation)
// and the POST route (authoritative). Only keys present in the form's config are
// parseable — unknown body keys are stripped, so forged payloads can never inject
// other Lead fields.

export type SubmissionMessages = {
  required: string;
  invalidEmail: string;
  invalidNumber: string;
  emailOrMobile: string;
};

export type SubmissionSchema = z.ZodType<Record<string, unknown>, Record<string, unknown>>;

function fieldSchema(key: FormFieldKey, required: boolean, msgs: SubmissionMessages): z.ZodType {
  if (key === "estimatedValue") {
    const num = z.coerce
      .number({ error: msgs.invalidNumber })
      .min(0, msgs.invalidNumber)
      .max(MAX_ESTIMATED_VALUE, msgs.invalidNumber);
    return z.preprocess(
      (v) => (v === "" || v == null ? undefined : v),
      required ? num : num.optional(),
    );
  }
  if (key === "email") {
    if (required) {
      return z
        .string({ error: msgs.required })
        .trim()
        .min(1, msgs.required)
        .max(MAX_FIELD_LEN)
        .email(msgs.invalidEmail);
    }
    return z
      .union([z.string().trim().max(MAX_FIELD_LEN).email(msgs.invalidEmail), z.literal("")])
      .optional();
  }
  const max = key === "expectedRequirement" ? MAX_TEXTAREA_LEN : MAX_FIELD_LEN;
  if (required) return z.string({ error: msgs.required }).trim().min(1, msgs.required).max(max);
  return z.union([z.string().trim().max(max), z.literal("")]).optional();
}

export function buildSubmissionSchema(
  fields: { key: FormFieldKey; required: boolean }[],
  msgs: SubmissionMessages,
): SubmissionSchema {
  const shape: Record<string, z.ZodType> = {};
  for (const f of fields) shape[f.key] = fieldSchema(f.key, f.required, msgs);
  const keys = new Set(fields.map((f) => f.key));

  return z.object(shape).superRefine((v, ctx) => {
    // Defense-in-depth: the builder already guarantees an email/mobile field.
    if (!keys.has("email") && !keys.has("mobile")) return;
    const rec = v as Record<string, unknown>;
    if (!rec.email && !rec.mobile) {
      ctx.addIssue({
        code: "custom",
        path: [keys.has("email") ? "email" : "mobile"],
        message: msgs.emailOrMobile,
      });
    }
  });
}
