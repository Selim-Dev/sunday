import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { GoalsView } from "@/features/goals/components/goals-view";

export default async function GoalsPage() {
  const user = await requireUser();
  if (!can(user.permissions, "goal", "view")) redirect("/dashboard");

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.goals} description={dict.goals.pageDescription} />
      <Suspense>
        <GoalsView />
      </Suspense>
    </>
  );
}
