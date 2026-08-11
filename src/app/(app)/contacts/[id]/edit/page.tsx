import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getContactById } from "@/features/contacts/api/queries";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { ContactForm } from "@/features/contacts/components/contact-form";

export default async function EditContactPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const contact = await getContactById(user, id);
  if (!contact) notFound();

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.edit} — ${contact.fullName}`} />
      <PageBody>
        <ContactForm contact={contact} />
      </PageBody>
    </>
  );
}
