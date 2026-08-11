import { redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { ExportCard } from "@/features/admin/components/export-card";

const ENTITIES = [
  { key: "leads", module: "lead" as const, label: "Leads" },
  { key: "contacts", module: "contact" as const, label: "Contacts" },
  { key: "accounts", module: "account" as const, label: "Accounts" },
  { key: "opportunities", module: "opportunity" as const, label: "Opportunities" },
  { key: "tasks", module: "task" as const, label: "Tasks" },
];

export default async function ExportPage() {
  const user = await requireUser();
  if (!can(user.permissions, "lead", "export") && !can(user.permissions, "account", "export")) {
    redirect("/dashboard");
  }
  const dict = getDictionary(await getLocale());
  const allowed = ENTITIES.filter((e) => can(user.permissions, e.module, "export"));

  return (
    <>
      <PageHeader title={dict.nav.export} description="Download CSV exports. Permission-gated and audit-logged." />
      <PageBody>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allowed.map((e) => (
            <ExportCard key={e.key} entity={e.key} label={e.label} />
          ))}
        </div>
      </PageBody>
    </>
  );
}
