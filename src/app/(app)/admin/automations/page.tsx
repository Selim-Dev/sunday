import { listAutomations } from "@/features/automations/api/queries";
import { AdminAutomations } from "@/features/automations/components/admin-automations";

export default async function AdminAutomationsPage() {
  const rules = await listAutomations();
  return <AdminAutomations rules={rules} />;
}
