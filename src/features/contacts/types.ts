import type { ContactStatus, ContactType } from "@/lib/enums";

export type Ref = { id: string; name: string } | null;

export type ContactDTO = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string;
  mobile?: string;
  jobTitle?: string;
  department?: string;
  officePhone?: string;
  city?: string;
  country?: string;
  contactType?: ContactType;
  status: ContactStatus;
  decisionRole?: string;
  influenceLevel?: string;
  relationshipStrength?: string;
  preferredContactMethod?: string;
  notes?: string;
  account: Ref;
  accountId?: string;
  /** Manually typed company, used when the contact has no linked Account. */
  companyName?: string;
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

export type ContactListResult = { rows: ContactDTO[]; total: number };
