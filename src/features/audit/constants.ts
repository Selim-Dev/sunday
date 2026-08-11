import type { AuditAction } from "@/lib/enums";

export const HISTORY_ENTITY_TYPES = [
  "Lead",
  "Contact",
  "Account",
  "Opportunity",
  "Task",
] as const;
export type HistoryEntityType = (typeof HISTORY_ENTITY_TYPES)[number];

/** URL segment used by GET /api/records/[type]/[id]/history */
export const HISTORY_URL_SEGMENT: Record<HistoryEntityType, string> = {
  Lead: "lead",
  Contact: "contact",
  Account: "account",
  Opportunity: "opportunity",
  Task: "task",
};

export const SEGMENT_TO_ENTITY: Record<string, HistoryEntityType> = {
  lead: "Lead",
  contact: "Contact",
  account: "Account",
  opportunity: "Opportunity",
  task: "Task",
};

/** StatusBadge entity for the `status` field, per record type. */
export const STATUS_ENTITY_BY_TYPE: Record<HistoryEntityType, string> = {
  Lead: "lead",
  Contact: "contact",
  Account: "account",
  Opportunity: "opportunity",
  Task: "task",
};

export type HistoryFieldKind =
  | "text"
  | "money"
  | "date"
  | "percent"
  | "user"
  | "status"
  | "enum"
  | "boolean";

/** field → i18n label key + render kind. Unlisted fields fall back to humanize(field) + "text". */
export const HISTORY_FIELD_META: Record<string, { labelKey: string; kind: HistoryFieldKind }> = {
  // shared
  name: { labelKey: "common.name", kind: "text" },
  status: { labelKey: "common.status", kind: "status" },
  stage: { labelKey: "common.stage", kind: "status" },
  priority: { labelKey: "common.priority", kind: "status" },
  ownerId: { labelKey: "common.owner", kind: "user" },
  estimatedValue: { labelKey: "common.value", kind: "money" },
  source: { labelKey: "common.source", kind: "enum" },
  city: { labelKey: "common.city", kind: "text" },
  country: { labelKey: "common.country", kind: "text" },
  industry: { labelKey: "common.industry", kind: "text" },
  email: { labelKey: "auth.email", kind: "text" },
  mobile: { labelKey: "common.mobile", kind: "text" },
  jobTitle: { labelKey: "common.jobTitle", kind: "text" },
  notes: { labelKey: "common.notes", kind: "text" },
  description: { labelKey: "common.description", kind: "text" },
  restored: { labelKey: "audit.fields.restored", kind: "boolean" },
  // lead
  companyName: { labelKey: "common.company", kind: "text" },
  contactPerson: { labelKey: "common.contact", kind: "text" },
  nextFollowUpAt: { labelKey: "common.followUp", kind: "date" },
  interestLevel: { labelKey: "audit.fields.interestLevel", kind: "enum" },
  qualificationNotes: { labelKey: "audit.fields.qualificationNotes", kind: "text" },
  expectedRequirement: { labelKey: "audit.fields.expectedRequirement", kind: "text" },
  scoreBand: { labelKey: "audit.fields.scoreBand", kind: "enum" },
  lostReason: { labelKey: "common.lostReason", kind: "text" },
  // contact
  firstName: { labelKey: "common.firstName", kind: "text" },
  lastName: { labelKey: "common.lastName", kind: "text" },
  department: { labelKey: "common.department", kind: "text" },
  officePhone: { labelKey: "common.officePhone", kind: "text" },
  contactType: { labelKey: "audit.fields.contactType", kind: "enum" },
  decisionRole: { labelKey: "common.decisionRole", kind: "text" },
  influenceLevel: { labelKey: "common.influence", kind: "enum" },
  relationshipStrength: { labelKey: "common.relationship", kind: "enum" },
  preferredContactMethod: { labelKey: "common.preferredContact", kind: "enum" },
  // account
  website: { labelKey: "common.website", kind: "text" },
  mainPhone: { labelKey: "common.mainPhone", kind: "text" },
  mainEmail: { labelKey: "common.mainEmail", kind: "text" },
  // opportunity
  probability: { labelKey: "common.probability", kind: "percent" },
  expectedCloseDate: { labelKey: "common.expectedCloseDate", kind: "date" },
  nextStep: { labelKey: "common.nextStep", kind: "text" },
  // task
  title: { labelKey: "common.name", kind: "text" },
  assignedToId: { labelKey: "common.assignee", kind: "user" },
  dueDate: { labelKey: "common.dueDate", kind: "date" },
};

/** Actions that always render as a single-line event (before/after ignored — e.g. conversion ids). */
export const SINGLE_LINE_ACTIONS: ReadonlySet<AuditAction> = new Set<AuditAction>([
  "login",
  "create",
  "delete",
  "conversion",
  "fileUpload",
  "fileDelete",
  "import",
  "export",
  "userCreate",
  "roleChange",
]);

export const AUDIT_ACTION_LABEL_KEYS: Record<AuditAction, string> = {
  login: "audit.actions.login",
  create: "audit.actions.create",
  update: "audit.actions.update",
  statusChange: "audit.actions.statusChange",
  stageChange: "audit.actions.stageChange",
  assignmentChange: "audit.actions.assignmentChange",
  conversion: "audit.actions.conversion",
  approvalDecision: "audit.actions.approvalDecision",
  fileUpload: "audit.actions.fileUpload",
  fileDelete: "audit.actions.fileDelete",
  import: "audit.actions.import",
  export: "audit.actions.export",
  userCreate: "audit.actions.userCreate",
  roleChange: "audit.actions.roleChange",
  delete: "audit.actions.delete",
};
