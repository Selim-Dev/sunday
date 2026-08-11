import "server-only";
import { connectDb } from "@/lib/db";
import { AutomationRule } from "@/features/automations/model/automation-rule.model";

export type AutomationRuleDTO = {
  id: string;
  name: string;
  module: string;
  event: string;
  conditions: { field?: string; op?: string; value?: unknown }[];
  actions: { type?: string; params?: Record<string, unknown> }[];
  isActive: boolean;
};

export async function listAutomations(): Promise<AutomationRuleDTO[]> {
  await connectDb();
  const docs = await AutomationRule.find().sort({ createdAt: -1 }).lean();
  // Deep-convert to guaranteed-plain primitives — the conditions/actions are Mixed
  // subdocuments, so we never hand a raw Mongoose value to a Client Component.
  return docs.map((d) => ({
    id: String(d._id),
    name: String(d.name ?? ""),
    module: String(d.module ?? ""),
    event: String(d.event ?? ""),
    conditions: ((d.conditions ?? []) as unknown as Record<string, unknown>[]).map((c) => ({
      field: c?.field != null ? String(c.field) : undefined,
      op: c?.op != null ? String(c.op) : undefined,
      value: c?.value != null ? String(c.value) : undefined,
    })),
    actions: ((d.actions ?? []) as unknown as Record<string, unknown>[]).map((a) => ({
      type: a?.type != null ? String(a.type) : undefined,
      params: Object.fromEntries(
        Object.entries((a?.params as Record<string, unknown>) ?? {}).map(([k, v]) => [k, v == null ? "" : String(v)]),
      ),
    })),
    isActive: Boolean(d.isActive),
  }));
}
