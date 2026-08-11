import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { LeadBoardView } from "@/features/leads/components/lead-board-view";

export default async function LeadBoardPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.leads} />
      <Suspense>
        <LeadBoardView />
      </Suspense>
    </>
  );
}
