import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getOpportunityById } from "@/features/opportunities/api/queries";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { OpportunityForm } from "@/features/opportunities/components/opportunity-form";

export default async function EditOpportunityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const opportunity = await getOpportunityById(user, id);
  if (!opportunity) notFound();

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.edit} — ${opportunity.name}`} />
      <PageBody>
        <OpportunityForm opportunity={opportunity} />
      </PageBody>
    </>
  );
}
