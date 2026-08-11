import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ContactsView } from "@/features/contacts/components/contacts-view";

export default async function ContactsPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.contacts} />
      <Suspense>
        <ContactsView />
      </Suspense>
    </>
  );
}
