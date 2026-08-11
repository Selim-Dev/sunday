import "server-only";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { connectDb } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { writeTimeline } from "@/lib/timeline";
import { notify } from "@/lib/notify";
import { leadAutomationSnapshot, runAutomations } from "@/server/automations";
import { DEFAULT_LOCALE, getDictionary, isLocale } from "@/lib/i18n";
import { Lead } from "@/features/leads/model/lead.model";
import { computeLeadScore } from "@/features/leads/scoring";
import { LeadForm } from "@/features/forms/model/lead-form.model";
import { buildSubmissionSchema } from "@/features/forms/submission";
import { verifyStamp } from "@/features/forms/lib/stamp";
import {
  DAILY_SUBMISSION_CAP,
  HONEYPOT_FIELD,
  MIN_FILL_MS,
  type FormFieldKey,
} from "@/features/forms/constants";

export type SubmitOutcome = {
  status: 200 | 400 | 404 | 429 | 500;
  body: { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
};

/**
 * Public submission pipeline: honeypot → min fill time → derived zod validation →
 * atomic daily-cap reservation → Lead create + the exact createLead side-effect
 * sequence (audit → timeline → notify → automations). The route handler owns
 * Content-Length, body parsing and the per-IP rate limit.
 */
export async function submitLeadForm(slug: string, raw: unknown): Promise<SubmitOutcome> {
  await connectDb();
  const form = await LeadForm.findOne({ slug: slug.toLowerCase(), isActive: true });
  if (!form) {
    // Unknown and inactive are indistinguishable — no enumeration.
    return {
      status: 404,
      body: { ok: false, error: getDictionary(DEFAULT_LOCALE).publicForm.errorClosed },
    };
  }

  const locale = isLocale(form.locale) ? form.locale : DEFAULT_LOCALE;
  const dict = getDictionary(locale);
  const body = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  // Honeypot: fake success, zero side-effects — don't teach bots the tell.
  const honeypot = body[HONEYPOT_FIELD];
  if (typeof honeypot === "string" && honeypot !== "") {
    return { status: 200, body: { ok: true } };
  }

  // Min fill time: the renderedAt token is server-signed, so both the issue time
  // and this check use the server clock (no client-clock skew or forgery).
  const renderedAt = verifyStamp(body.renderedAt);
  const now = Date.now();
  if (renderedAt === null || renderedAt > now || now - renderedAt < MIN_FILL_MS) {
    return { status: 400, body: { ok: false, error: dict.publicForm.errorTooFast } };
  }

  const msgs = {
    required: dict.publicForm.errorRequired,
    invalidEmail: dict.publicForm.errorInvalidEmail,
    invalidNumber: dict.publicForm.errorInvalidNumber,
    emailOrMobile: dict.publicForm.errorEmailOrMobile,
  };
  const fields = ((form.fields ?? []) as { key: string; required?: boolean }[]).map((f) => ({
    key: f.key as FormFieldKey,
    required: Boolean(f.required),
  }));
  const parsed = buildSubmissionSchema(fields, msgs).safeParse(body);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        ok: false,
        error: dict.publicForm.errorGeneric,
        fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      },
    };
  }

  // Durable daily cap — atomic two-step reservation, after validation so invalid
  // posts never consume cap or counter.
  const today = new Date().toISOString().slice(0, 10);
  let reserved =
    (
      await LeadForm.updateOne(
        {
          _id: form._id,
          isActive: true,
          dayKey: today,
          dailyCount: { $lt: DAILY_SUBMISSION_CAP },
        },
        { $inc: { dailyCount: 1, submissionCount: 1 } },
      )
    ).modifiedCount === 1;
  if (!reserved) {
    reserved =
      (
        await LeadForm.updateOne(
          { _id: form._id, isActive: true, dayKey: { $ne: today } },
          { $set: { dayKey: today, dailyCount: 1 }, $inc: { submissionCount: 1 } },
        )
      ).modifiedCount === 1;
  }
  if (!reserved) {
    // A concurrent request may have rolled dayKey to today between our two steps;
    // retry step 1 once before giving up so the day-boundary race doesn't reject.
    reserved =
      (
        await LeadForm.updateOne(
          { _id: form._id, isActive: true, dayKey: today, dailyCount: { $lt: DAILY_SUBMISSION_CAP } },
          { $inc: { dailyCount: 1, submissionCount: 1 } },
        )
      ).modifiedCount === 1;
  }
  if (!reserved) {
    // Distinguish the inactive-race (deactivated mid-flight) from a hit cap.
    const still = await LeadForm.exists({ _id: form._id, isActive: true });
    return still
      ? { status: 429, body: { ok: false, error: dict.publicForm.errorRateLimited } }
      : { status: 404, body: { ok: false, error: dict.publicForm.errorClosed } };
  }

  const v = parsed.data;
  const str = (key: FormFieldKey) => {
    const value = v[key];
    return typeof value === "string" && value !== "" ? value : undefined;
  };
  const estimatedValue = typeof v.estimatedValue === "number" ? v.estimatedValue : undefined;

  try {
    const scored = computeLeadScore({ estimatedValue });
    // Lead requires name/companyName/contactPerson — deterministic fallbacks
    // when the form omits those fields.
    const name = str("name") || str("companyName") || str("contactPerson") || "Web lead";
    const lead = await Lead.create({
      name,
      companyName: str("companyName") || name,
      contactPerson: str("contactPerson") || name,
      email: str("email"),
      mobile: str("mobile"),
      jobTitle: str("jobTitle"),
      city: str("city"),
      country: str("country"),
      industry: str("industry"),
      estimatedValue,
      expectedRequirement: str("expectedRequirement"),
      status: "new",
      source: "website",
      score: scored.score,
      scoreBand: scored.band,
      ownerId: form.assignToId,
      createdById: form.createdById,
      updatedById: form.createdById,
    });
    const id = String(lead._id);

    // Mirror createLead's side-effect order: audit → timeline → notify → automations.
    await writeAudit({
      userId: String(form.createdById),
      userName: "Web form",
      action: "create",
      entityType: "Lead",
      entityId: id,
      entityName: lead.name,
      after: { status: "new", source: "website", form: form.name },
    });
    await writeTimeline({
      type: "created",
      relatedType: "Lead",
      relatedId: id,
      actorId: String(form.createdById),
      isSystem: true,
      subject: lead.name,
      description: `Captured via web form "${form.name}"`,
      meta: { formId: String(form._id), formSlug: form.slug, formName: form.name },
    });
    await notify({
      userId: String(form.assignToId),
      type: "leadAssigned",
      title: `New web lead: ${lead.name}`,
      relatedType: "Lead",
      relatedId: id,
    });
    await runAutomations({
      event: "created",
      module: "lead",
      recordId: id,
      // Use the shared snapshot helper so estimatedValue-based rules match — the
      // same contract createLead follows.
      record: leadAutomationSnapshot(lead),
      actorId: String(form.createdById),
    });

    revalidatePath("/leads");
    return { status: 200, body: { ok: true } };
  } catch (err) {
    console.error("[forms] web submission failed", err);
    // Best-effort rollback of the reservation so failures never burn capacity.
    await LeadForm.updateOne(
      { _id: form._id },
      { $inc: { dailyCount: -1, submissionCount: -1 } },
    ).catch(() => undefined);
    return { status: 500, body: { ok: false, error: dict.publicForm.errorGeneric } };
  }
}
