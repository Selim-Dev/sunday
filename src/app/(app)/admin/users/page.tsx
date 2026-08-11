import { listUsers } from "@/features/admin/api/queries";
import { AdminUsers } from "@/features/admin/components/admin-users";

export default async function AdminUsersPage() {
  const users = await listUsers();
  return <AdminUsers users={users} />;
}
