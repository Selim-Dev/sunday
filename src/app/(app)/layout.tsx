import { requireUser } from "@/server/session";
import { getLabelOverrides } from "@/server/label-overrides";
import { getOrgProfile } from "@/server/org-profile";
import { AppShell } from "@/components/shared/app-shell";
import { LabelProvider } from "@/components/providers/label-provider";
import { FormatProvider } from "@/components/providers/format-provider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, labelOverrides, org] = await Promise.all([
    requireUser(),
    getLabelOverrides(),
    getOrgProfile(),
  ]);
  return (
    <LabelProvider overrides={labelOverrides}>
      <FormatProvider currency={org.currency} dateFormat={org.dateFormat}>
        <AppShell user={user}>{children}</AppShell>
      </FormatProvider>
    </LabelProvider>
  );
}
