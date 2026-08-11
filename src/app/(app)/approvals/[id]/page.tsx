import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { getApprovalById } from "@/features/approvals/api/queries";
import { getDictionary, getLocale } from "@/lib/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { ApprovalDetail } from "@/features/approvals/components/approval-detail";

export default async function ApprovalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const approval = await getApprovalById(user, id);
  if (!approval) notFound();

  const dict = getDictionary(await getLocale());
  return (
    <>
      <PageHeader title={dict.nav.approvals} />
      <ApprovalDetail approval={approval} />
    </>
  );
}
