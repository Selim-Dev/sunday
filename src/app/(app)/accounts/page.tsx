import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { AccountsView } from "@/features/accounts/components/accounts-view";

export default async function AccountsPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.accounts} />
      <Suspense>
        <AccountsView />
      </Suspense>
    </>
  );
}
