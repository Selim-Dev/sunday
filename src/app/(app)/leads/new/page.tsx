import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { LeadForm } from "@/features/leads/components/lead-form";

export default async function NewLeadPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.create} — ${dict.nav.leads}`} />
      <PageBody>
        <LeadForm />
      </PageBody>
    </>
  );
}
