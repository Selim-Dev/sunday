import { getDictionary, getLocale } from "@/lib/i18n";
import { translate } from "@/lib/i18n/translate";
import { STATUS_CONFIG } from "@/config/status";
import { getLabelOverrides } from "@/server/label-overrides";
import { getApprovalRules } from "@/server/approval-gate";
import { getOrgProfile } from "@/server/org-profile";
import { listTagsWithUsage } from "@/features/tags/api/queries";
import { LABEL_GROUPS, type LabelGroup } from "@/features/admin/schema";
import { AdminSettings, type LabelGroupData } from "@/features/admin/components/admin-settings";

const GROUP_TITLES: Record<LabelGroup, string> = {
  "lead.status": "Lead statuses",
  "opportunity.stage": "Opportunity stages",
  "contact.status": "Contact statuses",
  "account.status": "Account statuses",
};

export default async function AdminSettingsPage() {
  const dict = getDictionary(await getLocale());
  const overrides = await getLabelOverrides();
  const approvalRules = await getApprovalRules();
  const orgProfile = await getOrgProfile();
  const tags = await listTagsWithUsage();

  const groups: LabelGroupData[] = (Object.keys(LABEL_GROUPS) as LabelGroup[]).map((group) => {
    const entity = LABEL_GROUPS[group];
    const codes = Object.keys(STATUS_CONFIG[entity] ?? {});
    return {
      group,
      title: GROUP_TITLES[group],
      items: codes.map((code) => {
        const labelKey = `status.${entity}.${code}`;
        return {
          code,
          defaultLabel: translate(dict, labelKey),
          override: overrides[labelKey],
        };
      }),
    };
  });

  return (
    <AdminSettings
      groups={groups}
      orgProfile={orgProfile}
      approvalRules={approvalRules}
      tags={tags}
    />
  );
}
