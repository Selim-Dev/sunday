import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { OpportunityPipeline } from "@/features/opportunities/components/opportunity-pipeline";

export default async function OpportunitiesPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.opportunities} />
      <Suspense>
        <OpportunityPipeline />
      </Suspense>
    </>
  );
}
