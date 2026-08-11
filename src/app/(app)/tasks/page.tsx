import { Suspense } from "react";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { TasksView } from "@/features/tasks/components/tasks-view";

export default async function TasksPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.tasks} />
      <Suspense>
        <TasksView />
      </Suspense>
    </>
  );
}
