import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { getLeadById } from "@/features/leads/api/queries";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { LeadForm } from "@/features/leads/components/lead-form";

export default async function EditLeadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const lead = await getLeadById(user, id);
  if (!lead) notFound();
  // Read-only via a share (an @mention) — the form would only fail on save.
  if (lead.readOnly) redirect(`/leads/${id}`);

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.edit} — ${lead.name}`} />
      <PageBody>
        <LeadForm lead={lead} />
      </PageBody>
    </>
  );
}
