/** Client-safe automation enums (no server-only imports) — usable in the admin builder UI. */
import { LEAD_SOURCES, LEAD_STATUSES, OPPORTUNITY_STAGES, PRIORITIES } from "@/lib/enums";

export const AUTOMATION_EVENTS = [
  "created",
  "statusChanged",
  "stageChanged",
  "assigned",
] as const;
export type AutomationEvent = (typeof AUTOMATION_EVENTS)[number];

export const AUTOMATION_ACTION_TYPES = [
  "assignOwner",
  "createTask",
  "notify",
  "setField",
] as const;
export type AutomationActionType = (typeof AUTOMATION_ACTION_TYPES)[number];

export const AUTOMATION_MODULES = ["lead", "contact", "account", "opportunity"] as const;
export type AutomationModule = (typeof AUTOMATION_MODULES)[number];

/**
 * Events that actually reach the engine per module (see the runAutomations call
 * sites): leads fire on create + status change, opportunities on stage change.
 * contact/account never fire, so a rule on them can never match — the builder
 * hides them.
 */
export const MODULE_EVENTS: Record<AutomationModule, readonly AutomationEvent[]> = {
  lead: ["created", "statusChanged"],
  opportunity: ["stageChanged"],
  contact: [],
  account: [],
};

/** Modules the builder offers — only those with at least one firing event. */
export const AUTOMATABLE_MODULES = AUTOMATION_MODULES.filter(
  (m) => MODULE_EVENTS[m].length > 0,
);

/** setField targets per module — a field only exists on the model that has it. */
export const SETTABLE_FIELDS_BY_MODULE: Record<AutomationModule, readonly string[]> = {
  lead: ["priority", "scoreBand"],
  opportunity: ["priority", "nextStep"],
  contact: ["priority"],
  account: ["priority"],
};

export type ConditionFieldKind = "enum" | "number" | "user";

export type ConditionFieldDef = {
  key: string;
  kind: ConditionFieldKind;
  values?: readonly string[];
  /** STATUS_CONFIG entity for label-override-aware value labels. */
  statusEntity?: string;
};

// Whitelist per module — limited to the snapshot contract in src/server/automations.ts
// (leadAutomationSnapshot / opportunityAutomationSnapshot). Update both together.
export const CONDITION_FIELDS: Record<AutomationModule, ConditionFieldDef[]> = {
  lead: [
    { key: "status", kind: "enum", values: LEAD_STATUSES, statusEntity: "lead" },
    { key: "source", kind: "enum", values: LEAD_SOURCES },
    { key: "priority", kind: "enum", values: PRIORITIES, statusEntity: "priority" },
    // Mirrors the scoreBand enum in lead.model.ts.
    { key: "scoreBand", kind: "enum", values: ["hot", "warm", "cold"] },
    { key: "estimatedValue", kind: "number" },
    { key: "ownerId", kind: "user" },
  ],
  opportunity: [
    { key: "stage", kind: "enum", values: OPPORTUNITY_STAGES, statusEntity: "opportunity" },
    { key: "priority", kind: "enum", values: PRIORITIES, statusEntity: "priority" },
    { key: "estimatedValue", kind: "number" },
    { key: "ownerId", kind: "user" },
  ],
  // No events fire for these modules today (see the runAutomations call sites).
  contact: [],
  account: [],
};

export const CONDITION_OPS = ["eq", "ne", "gte", "lte"] as const;
export type ConditionOp = (typeof CONDITION_OPS)[number];
