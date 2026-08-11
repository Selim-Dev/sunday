import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ApprovalsView } from "@/features/approvals/components/approvals-view";

export default async function ApprovalsPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.approvals} description={dict.approvals.pageDescription} />
      <Suspense>
        <ApprovalsView />
      </Suspense>
    </>
  );
}
