import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/session";
import { can, type SessionUser } from "@/lib/rbac";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getReportsData } from "@/features/dashboard/api/reports";
import {
  parseReportWindow,
  windowKey,
  type ReportWindowInput,
} from "@/features/dashboard/report-period";
import { getReportStrings } from "@/features/dashboard/components/dashboard-i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ReportsView } from "@/features/dashboard/components/reports-view";
import { ReportToolbar } from "@/features/dashboard/components/report-toolbar";
import { ReportsSkeleton } from "@/features/dashboard/components/skeletons";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string; tab?: string }>;
}) {
  const user = await requireUser();
  if (!can(user.permissions, "report", "view")) redirect("/dashboard");

  const locale = await getLocale();
  const dict = getDictionary(locale);
  const rs = getReportStrings(locale);
  const win = parseReportWindow(await searchParams);
  const canExport = can(user.permissions, "opportunity", "export");

  return (
    <>
      <PageHeader title={dict.nav.reports} description={rs.reportsDescription}>
        <ReportToolbar window={win} canExport={canExport} />
      </PageHeader>
      {/* Keyed on the window: period changes re-stream the skeleton while the
          header + toolbar above stay interactive. */}
      <Suspense key={windowKey(win)} fallback={<ReportsSkeleton />}>
        <ReportsContent user={user} win={win} />
      </Suspense>
    </>
  );
}

async function ReportsContent({ user, win }: { user: SessionUser; win: ReportWindowInput }) {
  const data = await getReportsData(user, win);
  return <ReportsView data={data} />;
}
