/**
 * Single source of truth for status → color tone mapping, consistent across every entity.
 * Chips render as: tone @ ~12% bg + full-color text (no border).
 * "Closed-positive" states get a solid fill: Converted / Won → Verdant (success), Achieved → Midnight.
 * Admins may edit labels (via the dictionary) but never the tone.
 */
export type Tone =
  | "sky"
  | "goldenrod"
  | "sage"
  | "ember"
  | "steel"
  | "amber"
  | "verdant"
  | "midnight";

export const TONE_CLASS: Record<Tone, string> = {
  sky: "bg-info/12 text-info",
  goldenrod: "bg-warning/12 text-warning",
  sage: "bg-success/12 text-success",
  ember: "bg-destructive/12 text-destructive",
  steel: "bg-muted-foreground/12 text-muted-foreground",
  amber: "bg-accent/15 text-amber-ink",
  verdant: "bg-success text-success-foreground",
  midnight:
    "bg-primary text-accent border border-accent/50 dark:bg-primary-deep dark:text-accent dark:border-accent/40",
};

/** Small solid dot color per tone — used by priority + overdue indicators. */
export const TONE_DOT: Record<Tone, string> = {
  sky: "bg-info",
  goldenrod: "bg-warning",
  sage: "bg-success",
  ember: "bg-destructive",
  steel: "bg-muted-foreground",
  amber: "bg-accent",
  verdant: "bg-success",
  midnight: "bg-primary",
};

export type StatusMeta = { tone: Tone; labelKey: string };

type EntityStatusMap = Record<string, StatusMeta>;

export const STATUS_CONFIG: Record<string, EntityStatusMap> = {
  lead: {
    new: { tone: "sky", labelKey: "status.lead.new" },
    assigned: { tone: "sky", labelKey: "status.lead.assigned" },
    contacted: { tone: "goldenrod", labelKey: "status.lead.contacted" },
    inDiscussion: { tone: "goldenrod", labelKey: "status.lead.inDiscussion" },
    qualified: { tone: "sage", labelKey: "status.lead.qualified" },
    unqualified: { tone: "steel", labelKey: "status.lead.unqualified" },
    converted: { tone: "verdant", labelKey: "status.lead.converted" },
    lost: { tone: "ember", labelKey: "status.lead.lost" },
  },
  opportunity: {
    newOpportunity: { tone: "sky", labelKey: "status.opportunity.newOpportunity" },
    qualification: { tone: "sky", labelKey: "status.opportunity.qualification" },
    needsAnalysis: { tone: "goldenrod", labelKey: "status.opportunity.needsAnalysis" },
    proposalPreparation: { tone: "goldenrod", labelKey: "status.opportunity.proposalPreparation" },
    proposalSubmitted: { tone: "goldenrod", labelKey: "status.opportunity.proposalSubmitted" },
    negotiation: { tone: "amber", labelKey: "status.opportunity.negotiation" },
    won: { tone: "verdant", labelKey: "status.opportunity.won" },
    lost: { tone: "ember", labelKey: "status.opportunity.lost" },
  },
  task: {
    notStarted: { tone: "steel", labelKey: "status.task.notStarted" },
    inProgress: { tone: "sky", labelKey: "status.task.inProgress" },
    waiting: { tone: "goldenrod", labelKey: "status.task.waiting" },
    completed: { tone: "sage", labelKey: "status.task.completed" },
    cancelled: { tone: "ember", labelKey: "status.task.cancelled" },
  },
  contact: {
    active: { tone: "sage", labelKey: "status.contact.active" },
    inactive: { tone: "steel", labelKey: "status.contact.inactive" },
    doNotContact: { tone: "ember", labelKey: "status.contact.doNotContact" },
    leftCompany: { tone: "goldenrod", labelKey: "status.contact.leftCompany" },
    unknown: { tone: "steel", labelKey: "status.contact.unknown" },
  },
  account: {
    prospect: { tone: "sky", labelKey: "status.account.prospect" },
    activeCustomer: { tone: "sage", labelKey: "status.account.activeCustomer" },
    inactiveCustomer: { tone: "steel", labelKey: "status.account.inactiveCustomer" },
    partner: { tone: "amber", labelKey: "status.account.partner" },
    supplier: { tone: "sky", labelKey: "status.account.supplier" },
    lostCustomer: { tone: "ember", labelKey: "status.account.lostCustomer" },
  },
  approval: {
    draft: { tone: "steel", labelKey: "status.approval.draft" },
    submitted: { tone: "goldenrod", labelKey: "status.approval.submitted" },
    approved: { tone: "sage", labelKey: "status.approval.approved" },
    rejected: { tone: "ember", labelKey: "status.approval.rejected" },
    cancelled: { tone: "steel", labelKey: "status.approval.cancelled" },
  },
  goal: {
    achieved: { tone: "midnight", labelKey: "status.goal.achieved" },
    ahead: { tone: "sage", labelKey: "status.goal.ahead" },
    onPace: { tone: "sky", labelKey: "status.goal.onPace" },
    behind: { tone: "goldenrod", labelKey: "status.goal.behind" },
  },
  priority: {
    low: { tone: "steel", labelKey: "status.priority.low" },
    medium: { tone: "sky", labelKey: "status.priority.medium" },
    high: { tone: "goldenrod", labelKey: "status.priority.high" },
    urgent: { tone: "ember", labelKey: "status.priority.urgent" },
  },
};

export function getStatusMeta(entity: string, value: string | undefined | null): StatusMeta | undefined {
  if (!value) return undefined;
  return STATUS_CONFIG[entity]?.[value];
}
