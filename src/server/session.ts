import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { type SessionUser } from "@/lib/rbac";
import type { RoleKey } from "@/config/rbac.config";
import { getEffectivePermissions } from "@/server/rbac-overrides";
import { User } from "@/features/auth/model/user.model";
import "@/features/auth/model/role.model";

type FreshUser = {
  name: string;
  isActive: boolean;
  passwordChangedAt?: Date | null;
  teamId?: unknown;
  managerId?: unknown;
  roleId?: { key?: RoleKey } | null;
};

/**
 * Resolve the current user (with permission matrix) or null. Re-reads the user
 * from the DB every request so that: a deactivated account loses access
 * immediately (not after token expiry), role/team changes take effect at once,
 * and a password change invalidates older sessions. Memoized per request so the
 * many callers within one render share a single DB read.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;

  let doc: FreshUser | null;
  let roleKey: RoleKey;
  try {
    await connectDb();
    doc = await User.findById(session.user.id)
      .select("name isActive passwordChangedAt teamId managerId roleId")
      .populate<{ roleId: { key?: RoleKey } | null }>("roleId", "key")
      .lean<FreshUser>();

    // Account gone or deactivated → revoke.
    if (!doc || !doc.isActive) return null;

    // Password changed after this token was issued → revoke the stale session.
    const issuedAt = session.user.tokenIssuedAt;
    if (doc.passwordChangedAt && issuedAt != null) {
      const changedAtSec = Math.floor(new Date(doc.passwordChangedAt).getTime() / 1000);
      if (changedAtSec > issuedAt) return null;
    }

    roleKey = doc.roleId?.key ?? "viewer";
    return {
      userId: session.user.id,
      name: doc.name ?? session.user.name ?? "",
      email: session.user.email ?? "",
      roleKey,
      teamId: doc.teamId ? String(doc.teamId) : null,
      managerId: doc.managerId ? String(doc.managerId) : null,
      permissions: await getEffectivePermissions(roleKey),
    };
  } catch (err) {
    // A transient DB failure must not 500 the whole app (incl. the public login
    // page). Fail closed: treat as unauthenticated so auth screens still render.
    console.error("[session] user re-check failed", err);
    return null;
  }
});

/** For pages/layouts: redirect to /login when unauthenticated. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
