import type { OpportunityStage, Priority } from "@/lib/enums";

export type Ref = { id: string; name: string } | null;

export type OpportunityDTO = {
  id: string;
  name: string;
  stage: OpportunityStage;
  estimatedValue: number;
  expectedCloseDate: string;
  probability?: number;
  source?: string;
  priority?: Priority;
  description?: string;
  nextStep?: string;
  lostReason?: string;
  closedDate?: string;
  stageEnteredAt?: string;
  account: Ref;
  accountId: string;
  relatedContact: Ref;
  relatedContactId?: string;
  owner: Ref;
  ownerId: string;
  tags?: { id: string; name: string; color: string }[];
  isDeleted?: boolean;
  /** Visible through a share (an @mention) but outside the caller's write scope. */
  readOnly?: boolean;
  lastActivityAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type OpportunityListResult = { rows: OpportunityDTO[]; total: number };
