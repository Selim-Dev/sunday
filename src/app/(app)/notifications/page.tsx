import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationsView } from "@/features/notifications/components/notifications-view";

export default async function NotificationsPage() {
  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.notifications} />
      <NotificationsView />
    </>
  );
}
