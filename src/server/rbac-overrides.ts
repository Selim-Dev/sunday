import "server-only";
import { connectDb } from "@/lib/db";
import { Setting } from "@/features/admin/model/setting.model";
import {
  ROLE_KEYS,
  ROLE_PERMISSIONS,
  type PermissionMatrix,
  type RoleKey,
} from "@/config/rbac.config";

/**
 * Admin-editable RBAC overrides live in a single Setting doc (key `rbac.overrides`).
 * When a role has an override, it FULLY replaces that role's static matrix.
 * The `admin` role is never overridable — that is the lockout guard.
 * This is the single resolution point: `getSessionUser` reads effective permissions
 * here, so an admin's edits take effect for both the server `guard()` and client `useCan`
 * on the next request (nothing is baked into the JWT).
 */
export const RBAC_OVERRIDES_KEY = "rbac.overrides";

type RoleOverrides = Partial<Record<RoleKey, PermissionMatrix>>;

export async function getRoleOverrides(): Promise<RoleOverrides> {
  await connectDb();
  const doc = await Setting.findOne({ key: RBAC_OVERRIDES_KEY }).lean();
  return (doc?.value as RoleOverrides) ?? {};
}

export async function getEffectivePermissions(roleKey: RoleKey): Promise<PermissionMatrix> {
  if (roleKey === "admin") return ROLE_PERMISSIONS.admin;
  const overrides = await getRoleOverrides();
  return overrides[roleKey] ?? ROLE_PERMISSIONS[roleKey] ?? ROLE_PERMISSIONS.viewer;
}

/** Effective matrix for every role — used by the admin roles editor. */
export async function getEffectiveRoleMatrix(): Promise<Record<RoleKey, PermissionMatrix>> {
  const overrides = await getRoleOverrides();
  return Object.fromEntries(
    ROLE_KEYS.map((key) => [
      key,
      key === "admin" ? ROLE_PERMISSIONS.admin : overrides[key] ?? ROLE_PERMISSIONS[key],
    ]),
  ) as Record<RoleKey, PermissionMatrix>;
}
