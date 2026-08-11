import "server-only";
import { Types, type Model } from "mongoose";
import { notify } from "@/lib/notify";
import { writeAudit } from "@/lib/audit";
import { Lead, type LeadDoc } from "@/features/leads/model/lead.model";
import { Contact } from "@/features/contacts/model/contact.model";
import { Account } from "@/features/accounts/model/account.model";
import { Opportunity, type OpportunityDoc } from "@/features/opportunities/model/opportunity.model";
import { Task } from "@/features/tasks/model/task.model";
import {
  AutomationRule,
  type AutomationEvent,
} from "@/features/automations/model/automation-rule.model";

const MODELS: Record<string, Model<Record<string, unknown>>> = {
  lead: Lead as unknown as Model<Record<string, unknown>>,
  contact: Contact as unknown as Model<Record<string, unknown>>,
  account: Account as unknown as Model<Record<string, unknown>>,
  opportunity: Opportunity as unknown as Model<Record<string, unknown>>,
};

const RELATED_TYPE: Record<string, string> = {
  lead: "Lead",
  contact: "Contact",
  account: "Account",
  opportunity: "Opportunity",
};

// Only these fields may be written by a setField action — never status enums that
// could re-trigger the same rule, and never ownership (use assignOwner for that).
// Fields with a fixed value set are validated to protect enum integrity (updateOne
// does not run Mongoose validators by default).
const SETTABLE_FIELDS = new Set(["priority", "nextStep", "scoreBand"]);
const FIELD_VALUES: Record<string, readonly string[]> = {
  priority: ["low", "medium", "high", "urgent"],
  scoreBand: ["hot", "warm", "cold"],
};

const NOTIFY_TYPE: Record<string, "leadAssigned" | "opportunityStageChanged"> = {
  opportunity: "opportunityStageChanged",
};

/**
 * CONTRACT: every runAutomations call site MUST build ctx.record with these
 * helpers so rule conditions always evaluate against a stable, per-module shape.
 * CONDITION_FIELDS in features/automations/constants.ts mirrors these keys —
 * update both together.
 */
export function leadAutomationSnapshot(
  lead: Pick<LeadDoc, "ownerId" | "status" | "source" | "priority" | "scoreBand" | "estimatedValue">,
) {
  return {
    ownerId: lead.ownerId,
    status: lead.status,
    source: lead.source,
    priority: lead.priority,
    scoreBand: lead.scoreBand,
    estimatedValue: lead.estimatedValue,
  };
}

export function opportunityAutomationSnapshot(
  opp: Pick<OpportunityDoc, "ownerId" | "priority" | "estimatedValue">,
  stage: string,
) {
  return {
    ownerId: opp.ownerId,
    stage,
    priority: opp.priority,
    estimatedValue: opp.estimatedValue,
  };
}

type Condition = { field?: string; op?: string; value?: unknown };

function matches(conditions: Condition[], record: Record<string, unknown>): boolean {
  if (!conditions?.length) return true;
  return conditions.every((c) => {
    if (!c.field) return true;
    const actual = record[c.field];
    switch (c.op) {
      case "ne":
        // String-coerce both sides like `eq` — snapshot fields are ObjectIds /
        // numbers, so a raw `!==` against a string value is always true.
        return String(actual) !== String(c.value);
      case "gte":
        return Number(actual) >= Number(c.value);
      case "lte":
        return Number(actual) <= Number(c.value);
      case "eq":
      default:
        return String(actual) === String(c.value);
    }
  });
}

export type AutomationContext = {
  event: AutomationEvent;
  module: string;
  recordId: string;
  record: Record<string, unknown>;
  actorId: string;
};

/**
 * In-app automation engine. Invoked from the mutation pipeline AFTER audit/timeline.
 * Loads active rules for (module, event), evaluates conditions, executes actions.
 * Loop-safe: actions write via the model directly and never re-enter the pipeline.
 * Failures are swallowed (logged) so an automation can never break the user's action.
 */
export async function runAutomations(ctx: AutomationContext): Promise<void> {
  try {
    const rules = await AutomationRule.find({
      module: ctx.module,
      event: ctx.event,
      isActive: true,
    }).lean();
    if (!rules.length) return;

    const Model = MODELS[ctx.module];
    const recordId = new Types.ObjectId(ctx.recordId);
    const ownerId = ctx.record.ownerId ? String(ctx.record.ownerId) : ctx.actorId;
    // Prefer a type that reflects what actually happened (the event) so the
    // notification icon/label isn't mislabeled purely from the module.
    const notifyType =
      ctx.event === "statusChanged" || ctx.event === "stageChanged"
        ? "opportunityStageChanged"
        : ctx.event === "assigned"
          ? "leadAssigned"
          : (NOTIFY_TYPE[ctx.module] ?? "leadAssigned");

    for (const rule of rules) {
      if (!matches((rule.conditions as Condition[]) ?? [], ctx.record)) continue;

      for (const act of (rule.actions as { type?: string; params?: Record<string, unknown> }[]) ?? []) {
        const params = act.params ?? {};
        try {
          if (act.type === "assignOwner" && params.userId && Model) {
            await Model.updateOne({ _id: recordId }, { $set: { ownerId: new Types.ObjectId(String(params.userId)) } });
            await notify({
              userId: String(params.userId),
              type: "leadAssigned",
              title: `Auto-assigned via "${rule.name}"`,
              relatedType: RELATED_TYPE[ctx.module],
              relatedId: ctx.recordId,
            });
          } else if (act.type === "setField" && params.field && SETTABLE_FIELDS.has(String(params.field)) && Model) {
            const field = String(params.field);
            const allowed = FIELD_VALUES[field];
            // Protect enum integrity: updateOne skips Mongoose validators by default.
            if (!allowed || allowed.includes(String(params.value))) {
              await Model.updateOne({ _id: recordId }, { $set: { [field]: params.value } });
            } else {
              console.warn(`[automations] setField skipped: ${field}="${params.value}" not in [${allowed.join(", ")}]`);
            }
          } else if (act.type === "notify") {
            await notify({
              userId: String(params.userId ?? ownerId),
              type: notifyType,
              title: String(params.title ?? `Automation: ${rule.name}`),
              relatedType: RELATED_TYPE[ctx.module],
              relatedId: ctx.recordId,
            });
          } else if (act.type === "createTask") {
            const dueInDays = Number(params.dueInDays ?? 3);
            const due = new Date();
            due.setDate(due.getDate() + (Number.isFinite(dueInDays) ? dueInDays : 3));
            const assignee = new Types.ObjectId(String(params.userId ?? ownerId));
            await Task.create({
              title: String(params.title ?? `Follow up (${rule.name})`),
              assignedToId: assignee,
              dueDate: due,
              status: "notStarted",
              priority: String(params.priority ?? "medium"),
              relatedType: RELATED_TYPE[ctx.module],
              relatedId: recordId,
              ownerId: assignee,
              createdById: new Types.ObjectId(ctx.actorId),
              updatedById: new Types.ObjectId(ctx.actorId),
            } as never);
            await notify({
              userId: String(params.userId ?? ownerId),
              type: "taskAssigned",
              title: `Task created via "${rule.name}"`,
              relatedType: RELATED_TYPE[ctx.module],
              relatedId: ctx.recordId,
            });
          }
        } catch (err) {
          console.error(`[automations] action ${act.type} failed for rule ${rule.name}`, err);
        }
      }

      await writeAudit({
        userId: ctx.actorId,
        userName: "Automation",
        action: "update",
        entityType: RELATED_TYPE[ctx.module] ?? ctx.module,
        entityId: ctx.recordId,
        entityName: `Automation: ${rule.name}`,
      });
    }
  } catch (err) {
    console.error("[automations] runAutomations failed", err);
  }
}
