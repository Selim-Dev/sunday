import { redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { ImportWizard } from "@/features/import/components/import-wizard";

export default async function ImportPage() {
  const user = await requireUser();
  if (!can(user.permissions, "lead", "import") && !can(user.permissions, "account", "import")) {
    redirect("/dashboard");
  }
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.import} description={dict.import.subtitle} />
      <PageBody>
        <ImportWizard />
      </PageBody>
    </>
  );
}
