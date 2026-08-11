import { getEffectiveRoleMatrix } from "@/server/rbac-overrides";
import { AdminRoles } from "@/features/admin/components/admin-roles";

export default async function AdminRolesPage() {
  const matrix = await getEffectiveRoleMatrix();
  return <AdminRoles matrix={matrix} />;
}
