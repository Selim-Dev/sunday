import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { getTaskById } from "@/features/tasks/api/queries";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader, PageBody } from "@/components/shared/page-header";
import { TaskForm } from "@/features/tasks/components/task-form";

export default async function EditTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const task = await getTaskById(user, id);
  if (!task) notFound();
  // Read-only via a share (an @mention) — the form would only fail on save.
  if (task.readOnly) redirect(`/tasks/${id}`);

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={`${dict.common.edit} — ${task.title}`} />
      <PageBody>
        <TaskForm task={task} />
      </PageBody>
    </>
  );
}
