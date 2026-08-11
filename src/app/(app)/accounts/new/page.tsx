import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { AccountForm } from "@/features/accounts/components/account-form";

export default async function NewAccountPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.create} — ${dict.nav.accounts}`} />
      <PageBody>
        <AccountForm />
      </PageBody>
    </>
  );
}
