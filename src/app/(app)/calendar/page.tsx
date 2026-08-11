import { Suspense } from "react";
import { requireUser } from "@/server/session";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { CalendarView } from "@/features/my-work/components/calendar/calendar-view";

export default async function CalendarPage() {
  await requireUser();

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.calendar} description={dict.calendar.pageDescription} />
      <Suspense>
        <CalendarView />
      </Suspense>
    </>
  );
}
