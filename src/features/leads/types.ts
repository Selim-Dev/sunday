import type { LeadStatus, LeadSource, Priority } from "@/lib/enums";

export type OwnerRef = { id: string; name: string } | null;

export type LeadDTO = {
  id: string;
  name: string;
  companyName: string;
  contactPerson: string;
  email?: string;
  mobile?: string;
  status: LeadStatus;
  source: LeadSource;
  jobTitle?: string;
  city?: string;
  country?: string;
  industry?: string;
  priority?: Priority;
  estimatedValue?: number;
  expectedRequirement?: string;
  nextFollowUpAt?: string;
  lastContactedAt?: string;
  qualificationNotes?: string;
  interestLevel?: string;
  score?: number;
  scoreBand?: "hot" | "warm" | "cold";
  owner: OwnerRef;
  ownerId: string;
  tags?: { id: string; name: string; color: string }[];
  isDeleted?: boolean;
  convertedAccountId?: string;
  convertedContactId?: string;
  convertedOpportunityId?: string;
  createdAt: string;
  updatedAt: string;
};

export type LeadListResult = { rows: LeadDTO[]; total: number };
