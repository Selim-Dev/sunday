import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { OpportunityForm } from "@/features/opportunities/components/opportunity-form";

export default async function NewOpportunityPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.create} — ${dict.nav.opportunities}`} />
      <PageBody>
        <OpportunityForm />
      </PageBody>
    </>
  );
}
