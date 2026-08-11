import type { ModuleKey } from "@/config/rbac.config";

export const AGENDA_KINDS = ["task", "followUp", "approval", "opportunity"] as const;
export type AgendaKind = (typeof AGENDA_KINDS)[number];

/** Approvals have no reschedulable date field, so they never appear on the calendar. */
export const CALENDAR_KINDS = ["task", "followUp", "opportunity"] as const;
export type CalendarKind = (typeof CALENDAR_KINDS)[number];

export const BAND_KEYS = ["overdue", "today", "thisWeek", "nextWeek", "later", "noDate"] as const;
export type BandKey = (typeof BAND_KEYS)[number];

export const CALENDAR_VIEWS = ["month", "week"] as const;
export type CalendarViewMode = (typeof CALENDAR_VIEWS)[number];

export type AgendaScope = "me" | "team";

export type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** RBAC module governing each agenda kind (follow-ups live on leads). */
export const KIND_MODULE: Record<AgendaKind, ModuleKey> = {
  task: "task",
  followUp: "lead",
  approval: "approval",
  opportunity: "opportunity",
};
