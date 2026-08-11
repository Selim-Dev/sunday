"use server";

import { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { action } from "@/server/action-client";
import { guard } from "@/server/guard";
import { ActionError, NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import { User } from "@/features/auth/model/user.model";
import { Role } from "@/features/auth/model/role.model";
import { Setting } from "@/features/admin/model/setting.model";
import { RBAC_OVERRIDES_KEY } from "@/server/rbac-overrides";
import { LABEL_OVERRIDES_KEY } from "@/server/label-overrides";
import { APPROVAL_RULES_KEY } from "@/server/approval-gate";
import { ORG_PROFILE_KEY } from "@/server/org-profile";
import type { RoleKey } from "@/config/rbac.config";
import {
  createUserSchema,
  resetPasswordSchema,
  setActiveSchema,
  updateUserSchema,
  updateApprovalRulesSchema,
  updateOrgProfileSchema,
  updateRolePermissionsSchema,
  updateLabelOverridesSchema,
  LABEL_GROUPS,
} from "@/features/admin/schema";

async function roleIdForKey(key: RoleKey): Promise<Types.ObjectId> {
  const role = await Role.findOne({ key }).select("_id").lean();
  if (!role) throw new ActionError("Role not found — run the seed");
  return role._id as Types.ObjectId;
}

export const createUser = action(createUserSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageUsers");
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email }).select("_id").lean();
  if (existing) throw new ActionError("A user with this email already exists", { fieldErrors: { email: ["Already in use"] } });

  const roleId = await roleIdForKey(input.roleKey);
  const created = await User.create({
    name: input.name,
    email,
    passwordHash: await bcrypt.hash(input.password, 10),
    roleId,
    title: input.title,
    managerId: input.managerId ? new Types.ObjectId(input.managerId) : undefined,
    locale: input.locale,
    isActive: true,
  });
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "userCreate",
    entityType: "User",
    entityId: String(created._id),
    entityName: created.name,
  });
  revalidatePath("/admin/users");
  return { id: String(created._id) };
});

export const updateUser = action(updateUserSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageUsers");
  const target = await User.findById(input.id);
  if (!target) throw new NotFoundError();

  let roleChanged = false;
  if (input.patch.roleKey) {
    const newRoleId = await roleIdForKey(input.patch.roleKey);
    // Only a genuine role change counts — the edit form always submits roleKey, so
    // comparing against the current role keeps name/title edits out of the audit log
    // as spurious "roleChange" entries.
    if (String(newRoleId) !== String(target.roleId)) {
      // Prevent an admin from demoting themselves into a lockout (mirrors the
      // self-deactivation guard in setUserActive).
      if (input.id === user.userId) {
        throw new ActionError("You cannot change your own role");
      }
      target.roleId = newRoleId;
      roleChanged = true;
    }
  }
  if (input.patch.name !== undefined) target.name = input.patch.name;
  if (input.patch.title !== undefined) target.title = input.patch.title;
  if (input.patch.locale !== undefined) target.locale = input.patch.locale;
  if (input.patch.managerId !== undefined)
    target.managerId = input.patch.managerId ? new Types.ObjectId(input.patch.managerId) : undefined;
  await target.save();

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: roleChanged ? "roleChange" : "update",
    entityType: "User",
    entityId: input.id,
    entityName: target.name,
    after: roleChanged ? { roleKey: input.patch.roleKey } : undefined,
  });
  revalidatePath("/admin/users");
  return { id: input.id };
});

export const setUserActive = action(setActiveSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageUsers");
  if (input.id === user.userId) throw new ActionError("You cannot deactivate yourself");
  const target = await User.findById(input.id);
  if (!target) throw new NotFoundError();
  target.isActive = input.isActive;
  await target.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "User",
    entityId: input.id,
    entityName: target.name,
    after: { isActive: input.isActive },
  });
  revalidatePath("/admin/users");
  return { id: input.id };
});

export const resetUserPassword = action(resetPasswordSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageUsers");
  const target = await User.findById(input.id);
  if (!target) throw new NotFoundError();
  target.passwordHash = await bcrypt.hash(input.password, 10);
  // Stamp so existing sessions of the target user are revoked (session.ts checks
  // passwordChangedAt against the token's issued-at) — an admin reset must kick
  // out any active attacker session, same as a self-service reset.
  target.passwordChangedAt = new Date();
  await target.save();
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "User",
    entityId: input.id,
    entityName: target.name,
    after: { password: "reset" },
  });
  return { id: input.id };
});

export const updateRolePermissions = action(updateRolePermissionsSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  if (input.roleKey === "admin") throw new ActionError("The Admin role cannot be modified");

  // Drop modules with no granted actions to keep the override compact.
  const cleaned = Object.fromEntries(
    Object.entries(input.permissions).filter(([, p]) => p && p.actions.length > 0),
  );

  await Setting.updateOne(
    { key: RBAC_OVERRIDES_KEY },
    {
      $set: { [`value.${input.roleKey}`]: cleaned, updatedById: new Types.ObjectId(user.userId) },
    },
    { upsert: true },
  );

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "roleChange",
    entityType: "Role",
    entityName: input.roleKey,
    after: cleaned,
  });
  revalidatePath("/admin/roles");
  return { roleKey: input.roleKey };
});

export const updateLabelOverrides = action(updateLabelOverridesSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  const entity = LABEL_GROUPS[input.group];

  // Overrides are stored as a FLAT map keyed by the i18n labelKey (e.g.
  // "status.lead.qualified") — the same key StatusBadge looks up. We must NOT use
  // `value.<dotted.key>` in $set, because Mongo would treat the dots as path
  // traversal and nest the object, so the flat lookup would never find it.
  const existing = await Setting.findOne({ key: LABEL_OVERRIDES_KEY }).lean();
  const value: Record<string, string> = { ...((existing?.value as Record<string, string>) ?? {}) };
  for (const [code, label] of Object.entries(input.labels)) {
    const labelKey = `status.${entity}.${code}`;
    const trimmed = label.trim();
    if (trimmed) value[labelKey] = trimmed;
    else delete value[labelKey];
  }

  await Setting.updateOne(
    { key: LABEL_OVERRIDES_KEY },
    { $set: { value, updatedById: new Types.ObjectId(user.userId) } },
    { upsert: true },
  );

  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Setting",
    entityName: input.group,
    after: input.labels,
  });
  revalidatePath("/admin/settings");
  return { group: input.group };
});

export const updateApprovalRules = action(updateApprovalRulesSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  await Setting.updateOne(
    { key: APPROVAL_RULES_KEY },
    { $set: { value: input, updatedById: new Types.ObjectId(user.userId) } },
    { upsert: true },
  );
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Setting",
    entityName: "approval.rules",
    after: input,
  });
  revalidatePath("/admin/settings");
  return { saved: true };
});

export const updateOrgProfile = action(updateOrgProfileSchema, async ({ input, user }) => {
  await guard(user, "admin", "manageSettings");
  await Setting.updateOne(
    { key: ORG_PROFILE_KEY },
    { $set: { value: input, updatedById: new Types.ObjectId(user.userId) } },
    { upsert: true },
  );
  await writeAudit({
    userId: user.userId,
    userName: user.name,
    action: "update",
    entityType: "Setting",
    entityName: "org.profile",
    after: input,
  });
  // Currency/timezone/date-format affect every rendered page.
  revalidatePath("/", "layout");
  return { saved: true };
});
