import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { OpportunitiesListView } from "@/features/opportunities/components/opportunities-list-view";

export default async function OpportunitiesListPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.opportunities} />
      <Suspense>
        <OpportunitiesListView />
      </Suspense>
    </>
  );
}
