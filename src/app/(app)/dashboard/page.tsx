import { Suspense } from "react";
import { requireUser } from "@/server/session";
import type { SessionUser } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getDashboard } from "@/features/dashboard/api/queries";
import { PageHeader } from "@/components/shared/page-header";
import { Dashboard } from "@/features/dashboard/components/dashboard";
import { DashboardSkeleton } from "@/features/dashboard/components/skeletons";

export default async function DashboardPage() {
  const user = await requireUser();
  const dict = getDictionary(await getLocale());

  return (
    <>
      <PageHeader
        title={dict.nav.dashboard}
        description={`${dict.auth.welcome}, ${user.name.split(" ")[0]}`}
      />
      {/* The header paints immediately; the analytics payload streams in. */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent user={user} />
      </Suspense>
    </>
  );
}

async function DashboardContent({ user }: { user: SessionUser }) {
  const data = await getDashboard(user);
  return <Dashboard data={data} />;
}
