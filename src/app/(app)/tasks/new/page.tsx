import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { TaskForm } from "@/features/tasks/components/task-form";

export default async function NewTaskPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.create} — ${dict.nav.tasks}`} />
      <PageBody>
        <TaskForm />
      </PageBody>
    </>
  );
}
