import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { getDictionary, getDir } from "@/lib/i18n";
import { getPublicLeadFormBySlug } from "@/features/forms/api/queries";
import { PublicLeadForm } from "@/features/forms/components/public-lead-form";
import { signStamp } from "@/features/forms/lib/stamp";
import { BrandLogo } from "@/components/shared/brand-logo";

// DB-backed, per-request; never statically cached (fresh isActive/fields).
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const form = await getPublicLeadFormBySlug(slug);
  return {
    title: form?.title ?? "Form",
    robots: { index: false, follow: false },
  };
}

export default async function PublicFormPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const form = await getPublicLeadFormBySlug(slug);
  if (!form) notFound();

  // The form's own locale drives everything — NOT the visitor's cookie locale.
  const dict = getDictionary(form.locale);
  const dir = getDir(form.locale);

  const fields = form.fields.map((f) => ({
    key: f.key,
    label: f.label ?? dict.publicForm.fields[f.key],
    required: f.required,
  }));

  const strings = {
    submit: dict.publicForm.submit,
    submitting: dict.publicForm.submitting,
    optional: dict.publicForm.optional,
    successTitle: dict.publicForm.successTitle,
    successBody: dict.publicForm.successBody,
    submitAnother: dict.publicForm.submitAnother,
    errorGeneric: dict.publicForm.errorGeneric,
    errorTooFast: dict.publicForm.errorTooFast,
    errorRateLimited: dict.publicForm.errorRateLimited,
    errorClosed: dict.publicForm.errorClosed,
    msgs: {
      required: dict.publicForm.errorRequired,
      invalidEmail: dict.publicForm.errorInvalidEmail,
      invalidNumber: dict.publicForm.errorInvalidNumber,
      emailOrMobile: dict.publicForm.errorEmailOrMobile,
    },
  };

  return (
    <div
      lang={form.locale}
      dir={dir}
      className={cn(
        "mx-auto flex min-h-svh w-full max-w-xl flex-col px-4 py-10",
        form.locale === "ar" && "font-arabic",
      )}
    >
      <header className="mb-6 flex justify-center">
        <BrandLogo />
      </header>
      <div className="bg-card border-border rounded-xl border p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-xl font-semibold tracking-tight">{form.title}</h1>
        {form.description && (
          <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
            {form.description}
          </p>
        )}
        <div className="mt-6">
          <PublicLeadForm slug={slug} fields={fields} strings={strings} stamp={signStamp()} />
        </div>
      </div>
      <footer className="text-muted-foreground mt-6 text-center text-xs">
        {dict.publicForm.poweredBy}
      </footer>
    </div>
  );
}
