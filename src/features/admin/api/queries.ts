import "server-only";
import { connectDb } from "@/lib/db";
import { serializeDoc } from "@/lib/serialize";
import { User } from "@/features/auth/model/user.model";
import { Role } from "@/features/auth/model/role.model";
import type { RoleKey } from "@/config/rbac.config";

export type AdminUserDTO = {
  id: string;
  name: string;
  email: string;
  roleKey: RoleKey;
  roleName: string;
  title?: string;
  managerId?: string;
  isActive: boolean;
  locale: string;
  lastLoginAt?: string;
};

export async function listUsers(): Promise<AdminUserDTO[]> {
  await connectDb();
  const docs = await User.find().sort({ createdAt: -1 }).populate("roleId", "key name").lean();
  return docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    const role = raw.roleId as { key: RoleKey; name: string } | null;
    return {
      id: raw.id as string,
      name: raw.name as string,
      email: raw.email as string,
      roleKey: role?.key ?? "viewer",
      roleName: role?.name ?? "—",
      title: raw.title as string | undefined,
      managerId: raw.managerId as string | undefined,
      isActive: Boolean(raw.isActive),
      locale: (raw.locale as string) ?? "en",
      lastLoginAt: raw.lastLoginAt as string | undefined,
    };
  });
}

export type RoleDTO = {
  id: string;
  key: RoleKey;
  name: string;
  isSystem: boolean;
  permissions: Record<string, { actions: string[]; scope: string }>;
};

export async function listRoles(): Promise<RoleDTO[]> {
  await connectDb();
  const docs = await Role.find().sort({ name: 1 }).lean();
  return docs.map((d) => {
    const raw = serializeDoc<Record<string, unknown>>(d);
    return {
      id: raw.id as string,
      key: raw.key as RoleKey,
      name: raw.name as string,
      isSystem: Boolean(raw.isSystem),
      permissions: (raw.permissions as Record<string, { actions: string[]; scope: string }>) ?? {},
    };
  });
}
