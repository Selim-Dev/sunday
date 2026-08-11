import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { LeadsView } from "@/features/leads/components/leads-view";

export default async function LeadsPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.leads} />
      <Suspense>
        <LeadsView />
      </Suspense>
    </>
  );
}
