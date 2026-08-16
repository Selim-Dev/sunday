import type { AccountStatus, Priority } from "@/lib/enums";

export type OwnerRef = { id: string; name: string } | null;

export type AccountDTO = {
  id: string;
  name: string;
  status: AccountStatus;
  industry?: string;
  city?: string;
  country?: string;
  website?: string;
  mainPhone?: string;
  mainEmail?: string;
  priority?: Priority;
  notes?: string;
  owner: OwnerRef;
  ownerId: string;
  tags?: { id: string; name: string; color: string }[];
  isDeleted?: boolean;
  /** Visible through a share (an @mention) but outside the caller's write scope. */
  readOnly?: boolean;
  contactsCount?: number;
  openOpportunitiesCount?: number;
  lastActivityAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type AccountListResult = { rows: AccountDTO[]; total: number };
export type Option = { id: string; label: string };
