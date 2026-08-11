import { redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { AdminNav } from "@/features/admin/components/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!can(user.permissions, "admin", "manageSettings")) redirect("/dashboard");
  const dict = getDictionary(await getLocale());

  return (
    <>
      <PageHeader title={dict.nav.admin} />
      <AdminNav />
      {children}
    </>
  );
}
