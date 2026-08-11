/** Single source of truth for CRM enums — shared by Mongoose schemas, zod, and UI selects/filters. */

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const LEAD_STATUSES = [
  "new",
  "assigned",
  "contacted",
  "inDiscussion",
  "qualified",
  "unqualified",
  "converted",
  "lost",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** Statuses shown as Kanban columns (excludes unqualified — surfaced via filter). */
export const LEAD_KANBAN_STATUSES = [
  "new",
  "assigned",
  "contacted",
  "inDiscussion",
  "qualified",
  "converted",
  "lost",
] as const;

export const LEAD_SOURCES = [
  "website",
  "referral",
  "event",
  "coldCall",
  "campaign",
  "partner",
  "socialMedia",
  "other",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const INTEREST_LEVELS = ["low", "medium", "high"] as const;

export const CONTACT_TYPES = [
  "decisionMaker",
  "influencer",
  "procurement",
  "finance",
  "technical",
  "operations",
  "executive",
  "generalContact",
] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

export const CONTACT_STATUSES = [
  "active",
  "inactive",
  "doNotContact",
  "leftCompany",
  "unknown",
] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const INFLUENCE_LEVELS = ["low", "medium", "high"] as const;
export const RELATIONSHIP_STRENGTHS = ["weak", "moderate", "strong"] as const;
export const PREFERRED_CONTACT_METHODS = ["email", "phone", "mobile", "meeting"] as const;

export const ACCOUNT_STATUSES = [
  "prospect",
  "activeCustomer",
  "inactiveCustomer",
  "partner",
  "supplier",
  "lostCustomer",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const OPPORTUNITY_STAGES = [
  "newOpportunity",
  "qualification",
  "needsAnalysis",
  "proposalPreparation",
  "proposalSubmitted",
  "negotiation",
  "won",
  "lost",
] as const;
export type OpportunityStage = (typeof OPPORTUNITY_STAGES)[number];

export const OPPORTUNITY_SOURCES = [
  "lead",
  "referral",
  "inbound",
  "outbound",
  "partner",
  "other",
] as const;

export const TASK_STATUSES = [
  "notStarted",
  "inProgress",
  "waiting",
  "completed",
  "cancelled",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const ACTIVITY_TYPES = [
  "call",
  "meeting",
  "email",
  "siteVisit",
  "followUp",
  "proposalReview",
  "internalNote",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const SYSTEM_EVENT_TYPES = [
  "statusChange",
  "stageChange",
  "assignmentChange",
  "conversion",
  "approvalDecision",
  "attachmentAdded",
  "created",
] as const;

export const APPROVAL_TYPES = [
  "leadConversion",
  "proposalSubmission",
  "discountRequest",
  "opportunityWonLost",
] as const;
export type ApprovalType = (typeof APPROVAL_TYPES)[number];

export const APPROVAL_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "cancelled",
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  "leadAssigned",
  "taskAssigned",
  "followUpDue",
  "followUpOverdue",
  "approvalRequested",
  "approvalApproved",
  "approvalRejected",
  "commentMention",
  "opportunityStageChanged",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const FILE_TYPES = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "png",
  "jpg",
  "ppt",
  "pptx",
] as const;

/** Polymorphic target entity types for timeline children (notes/activities/tasks/etc). Client-safe. */
export const RELATED_TYPES = ["Lead", "Contact", "Account", "Opportunity", "Task"] as const;
export type RelatedType = (typeof RELATED_TYPES)[number];

export const AUDIT_ACTIONS = [
  "login",
  "create",
  "update",
  "statusChange",
  "stageChange",
  "assignmentChange",
  "conversion",
  "approvalDecision",
  "fileUpload",
  "fileDelete",
  "import",
  "export",
  "userCreate",
  "roleChange",
  "delete",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
