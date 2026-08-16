import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { getAccountById } from "@/features/accounts/api/queries";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { AccountForm } from "@/features/accounts/components/account-form";

export default async function EditAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const account = await getAccountById(user, id);
  if (!account) notFound();
  // Read-only via a share (an @mention) — the form would only fail on save.
  if (account.readOnly) redirect(`/accounts/${id}`);

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.edit} — ${account.name}`} />
      <PageBody>
        <AccountForm account={account} />
      </PageBody>
    </>
  );
}
