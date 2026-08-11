import { z } from "zod";
import {
  AUTOMATION_EVENTS,
  AUTOMATION_ACTION_TYPES,
  AUTOMATION_MODULES,
  MODULE_EVENTS,
  SETTABLE_FIELDS_BY_MODULE,
  type AutomationModule,
} from "@/features/automations/constants";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export { AUTOMATION_MODULES };

const automationFields = {
  name: z.string().trim().min(1, "Name is required").max(80),
  module: z.enum(AUTOMATION_MODULES),
  event: z.enum(AUTOMATION_EVENTS),
  conditions: z
    .array(
      z.object({
        field: z.string().trim().min(1),
        op: z.enum(["eq", "ne", "gte", "lte"]),
        // Non-empty — an empty numeric value coerces to 0 and matches broadly.
        value: z.string().trim().min(1, "Value is required"),
      }),
    )
    .max(5)
    .default([]),
  actions: z
    .array(
      z.object({
        type: z.enum(AUTOMATION_ACTION_TYPES),
        params: z.record(z.string(), z.string()).default({}),
      }),
    )
    .min(1, "Add at least one action")
    .max(5),
} as const;

type AutomationShape = {
  module: string;
  event: string;
  actions: { type: string; params: Record<string, string> }[];
};

function refineAutomation(d: AutomationShape, ctx: z.RefinementCtx) {
  const moduleKey = d.module as AutomationModule;
  if (!MODULE_EVENTS[moduleKey]?.includes(d.event as never)) {
    ctx.addIssue({ code: "custom", path: ["event"], message: "This event never fires for this module" });
  }
  // A setField action can only target a field that exists on this module.
  d.actions.forEach((a, i) => {
    if (a.type === "setField") {
      const field = a.params.field;
      if (field && !SETTABLE_FIELDS_BY_MODULE[moduleKey]?.includes(field)) {
        ctx.addIssue({
          code: "custom",
          path: ["actions", i, "params", "field"],
          message: "This field can't be set on this module",
        });
      }
      // An empty value silently no-ops at runtime — require it explicitly.
      if (!a.params.value?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["actions", i, "params", "value"],
          message: "Value is required",
        });
      }
    }
  });
}

export const createAutomationSchema = z.object(automationFields).superRefine(refineAutomation);

export const updateAutomationSchema = z
  .object({ id: objectId, ...automationFields })
  .superRefine(refineAutomation);

export const toggleAutomationSchema = z.object({ id: objectId, isActive: z.boolean() });
export const deleteAutomationSchema = z.object({ id: objectId });
