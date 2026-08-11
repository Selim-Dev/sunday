import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { ContactForm } from "@/features/contacts/components/contact-form";

export default async function NewContactPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.create} — ${dict.nav.contacts}`} />
      <PageBody>
        <ContactForm />
      </PageBody>
    </>
  );
}
