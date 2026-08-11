/**
 * Data-driven RBAC. Roles × actions × record-access scope.
 * This file is client-safe (no server-only imports) so the UI can resolve
 * "can I?" from the role key without a server round-trip. The server re-checks
 * every action regardless — UI hiding is cosmetic.
 */
export const ROLE_KEYS = [
  "admin",
  "salesManager",
  "salesUser",
  "executive",
  "viewer",
] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const PERMISSION_ACTIONS = [
  "view",
  "create",
  "edit",
  "delete",
  "assign",
  "import",
  "export",
  "approve",
  "manageUsers",
  "manageSettings",
  "viewAudit",
] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const MODULES = [
  "lead",
  "contact",
  "account",
  "opportunity",
  "task",
  "activity",
  "note",
  "attachment",
  "approval",
  "goal",
  "report",
  "notification",
  "admin",
  "audit",
] as const;
export type ModuleKey = (typeof MODULES)[number];

export const ACCESS_SCOPES = ["own", "team", "all"] as const;
export type AccessScope = (typeof ACCESS_SCOPES)[number];

export type ModulePermission = { actions: PermissionAction[]; scope: AccessScope };
export type PermissionMatrix = Partial<Record<ModuleKey, ModulePermission>>;

const CRM_MODULES: ModuleKey[] = [
  "lead",
  "contact",
  "account",
  "opportunity",
  "task",
  "activity",
  "note",
  "attachment",
];

function grant(
  modules: ModuleKey[],
  actions: PermissionAction[],
  scope: AccessScope,
): PermissionMatrix {
  return Object.fromEntries(modules.map((m) => [m, { actions, scope }]));
}

export const ROLE_PERMISSIONS: Record<RoleKey, PermissionMatrix> = {
  admin: {
    ...grant(
      [...MODULES],
      [...PERMISSION_ACTIONS],
      "all",
    ),
  },
  salesManager: {
    ...grant(
      CRM_MODULES,
      ["view", "create", "edit", "delete", "assign", "export"],
      "team",
    ),
    approval: { actions: ["view", "create", "approve"], scope: "team" },
    goal: { actions: ["view", "create", "edit", "delete"], scope: "team" },
    report: { actions: ["view"], scope: "team" },
    notification: { actions: ["view"], scope: "own" },
  },
  salesUser: {
    ...grant(CRM_MODULES, ["view", "create", "edit"], "own"),
    approval: { actions: ["view", "create"], scope: "own" },
    goal: { actions: ["view"], scope: "own" },
    report: { actions: ["view"], scope: "own" },
    notification: { actions: ["view"], scope: "own" },
  },
  executive: {
    ...grant([...CRM_MODULES], ["view"], "all"),
    approval: { actions: ["view"], scope: "all" },
    goal: { actions: ["view"], scope: "all" },
    report: { actions: ["view"], scope: "all" },
    notification: { actions: ["view"], scope: "own" },
  },
  viewer: {
    ...grant([...CRM_MODULES], ["view"], "own"),
    report: { actions: ["view"], scope: "own" },
    notification: { actions: ["view"], scope: "own" },
  },
};

export const ROLE_LABEL_KEYS: Record<RoleKey, string> = {
  admin: "roles.admin",
  salesManager: "roles.salesManager",
  salesUser: "roles.salesUser",
  executive: "roles.executive",
  viewer: "roles.viewer",
};
