import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import type { SessionUser } from "@/lib/rbac";
import { isLocale, DEFAULT_LOCALE } from "@/lib/i18n/config";
import { LeadForm } from "@/features/forms/model/lead-form.model";
import type { FormFieldKey } from "@/features/forms/constants";
import type {
  LeadFormDTO,
  LeadFormFieldDTO,
  LeadFormListResult,
  PublicLeadFormDTO,
} from "@/features/forms/types";

function toFieldDTOs(fields: unknown): LeadFormFieldDTO[] {
  return ((fields ?? []) as { key: string; label?: string; required?: boolean; order?: number }[])
    .map((f) => ({
      key: f.key as FormFieldKey,
      label: f.label || undefined,
      required: Boolean(f.required),
      order: Number(f.order ?? 0),
    }))
    .sort((a, b) => a.order - b.order);
}

/** Admin list — the route enforces the permission (mirrors listAutomations). */
export async function listLeadForms(_user: SessionUser): Promise<LeadFormListResult> {
  await connectDb();
  const docs = await LeadForm.find()
    .sort({ createdAt: -1 })
    .populate<{ assignToId: { _id: Types.ObjectId; name: string } | null }>("assignToId", "name")
    .lean();

  const rows: LeadFormDTO[] = docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    slug: d.slug,
    title: d.title,
    description: d.description || undefined,
    locale: isLocale(d.locale) ? d.locale : DEFAULT_LOCALE,
    isActive: Boolean(d.isActive),
    fields: toFieldDTOs(d.fields),
    assignTo: d.assignToId
      ? { id: String(d.assignToId._id), name: d.assignToId.name }
      : null,
    submissionCount: Number(d.submissionCount ?? 0),
    createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
    updatedAt: d.updatedAt instanceof Date ? d.updatedAt.toISOString() : String(d.updatedAt),
  }));

  return { rows, total: rows.length };
}

/** Public lookup — never exposes assignToId/createdById/counters. Inactive and unknown are indistinguishable. */
export async function getPublicLeadFormBySlug(slug: string): Promise<PublicLeadFormDTO | null> {
  await connectDb();
  const doc = await LeadForm.findOne({ slug: slug.toLowerCase(), isActive: true })
    .select("name title description locale fields")
    .lean();
  if (!doc) return null;

  return {
    name: doc.name,
    title: doc.title,
    description: doc.description || undefined,
    locale: isLocale(doc.locale) ? doc.locale : DEFAULT_LOCALE,
    fields: toFieldDTOs(doc.fields),
  };
}
