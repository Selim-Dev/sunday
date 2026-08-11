import {
  ROLE_PERMISSIONS,
  type AccessScope,
  type ModuleKey,
  type PermissionAction,
  type PermissionMatrix,
  type RoleKey,
} from "@/config/rbac.config";

/** The shape of the current user the app carries around (client-safe, no secrets). */
export type SessionUser = {
  userId: string;
  name: string;
  email: string;
  roleKey: RoleKey;
  teamId: string | null;
  managerId: string | null;
  permissions: PermissionMatrix;
};

export function resolvePermissions(roleKey: RoleKey): PermissionMatrix {
  return ROLE_PERMISSIONS[roleKey] ?? ROLE_PERMISSIONS.viewer;
}

/** Pure permission check. `module.action`, e.g. can(perms, "lead", "export"). */
export function can(
  permissions: PermissionMatrix,
  module: ModuleKey,
  action: PermissionAction,
): boolean {
  return Boolean(permissions[module]?.actions.includes(action));
}

export function scopeFor(
  permissions: PermissionMatrix,
  module: ModuleKey,
): AccessScope | undefined {
  return permissions[module]?.scope;
}

/** Parse a "module.action" string (used by the <Can> gate). */
export function parsePermission(key: string): [ModuleKey, PermissionAction] {
  const [module, action] = key.split(".") as [ModuleKey, PermissionAction];
  return [module, action];
}
