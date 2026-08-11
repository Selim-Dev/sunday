import type { Locale } from "@/lib/i18n/config";
import type { FormFieldKey } from "./constants";

export type LeadFormFieldDTO = {
  key: FormFieldKey;
  label?: string;
  required: boolean;
  order: number;
};

export type LeadFormDTO = {
  id: string;
  name: string;
  slug: string;
  title: string;
  description?: string;
  locale: Locale;
  isActive: boolean;
  fields: LeadFormFieldDTO[];
  assignTo: { id: string; name: string } | null;
  submissionCount: number;
  createdAt: string;
  updatedAt: string;
};

export type LeadFormListResult = { rows: LeadFormDTO[]; total: number };

/** Shape exposed to the anonymous public page — never ids, counters or ownership. */
export type PublicLeadFormDTO = {
  name: string;
  title: string;
  description?: string;
  locale: Locale;
  fields: LeadFormFieldDTO[];
};
