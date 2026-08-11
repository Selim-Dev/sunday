import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ActivitiesView } from "@/features/activities/components/activities-view";

export default async function ActivitiesPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.activities} />
      <Suspense>
        <ActivitiesView />
      </Suspense>
    </>
  );
}
