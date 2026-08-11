import { Suspense } from "react";
import { requireUser } from "@/server/session";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { MyWorkView } from "@/features/my-work/components/my-work-view";

export default async function MyWorkPage() {
  await requireUser();

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.myWork} description={dict.myWork.pageDescription} />
      <Suspense>
        <MyWorkView />
      </Suspense>
    </>
  );
}
