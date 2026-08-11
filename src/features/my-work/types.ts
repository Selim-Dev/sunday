import type { AgendaKind, BandKey } from "./constants";

export type Ref = { id: string; name: string } | null;

export type AgendaItemDTO = {
  /** Source record id. */
  id: string;
  /** `${kind}:${id}` — unique dnd/list id across sources. */
  key: string;
  kind: AgendaKind;
  title: string;
  href: string;
  /** ISO — dueDate | nextFollowUpAt | submittedAt | expectedCloseDate. */
  date: string | null;
  /** Raw enum value for StatusBadge. */
  status: string;
  /** STATUS_CONFIG entity for the tone lookup client-side. */
  statusEntity: "task" | "lead" | "approval" | "opportunity";
  priority?: string | null;
  /** task: relatedType | followUp: companyName | approval: type | opportunity: account name. */
  relatedLabel?: string | null;
  /** task: assignee | followUp/opportunity: owner | approval: requester. */
  owner: Ref;
  done: boolean;
  /** Server truth; client additionally requires can(module, "edit"). */
  draggable: boolean;
};

export type MyWorkResult = {
  bands: Record<BandKey, AgendaItemDTO[]>;
  total: number;
  generatedAt: string;
};

export type CalendarResult = { items: AgendaItemDTO[]; from: string; to: string };
