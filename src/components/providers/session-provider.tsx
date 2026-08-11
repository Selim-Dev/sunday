"use client";

import { createContext, useContext } from "react";
import { can, type SessionUser } from "@/lib/rbac";
import type { ModuleKey, PermissionAction } from "@/config/rbac.config";

const SessionContext = createContext<SessionUser | null>(null);

export function SessionProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

export function useSessionUser(): SessionUser {
  const user = useContext(SessionContext);
  if (!user) throw new Error("useSessionUser must be used within a SessionProvider");
  return user;
}

export function useCan(module: ModuleKey, action: PermissionAction): boolean {
  const user = useSessionUser();
  return can(user.permissions, module, action);
}
