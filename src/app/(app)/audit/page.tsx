import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { AuditView } from "@/features/audit/components/audit-view";

export default async function AuditPage() {
  const user = await requireUser();
  if (!can(user.permissions, "audit", "viewAudit")) redirect("/dashboard");

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.audit} />
      <Suspense>
        <AuditView />
      </Suspense>
    </>
  );
}
