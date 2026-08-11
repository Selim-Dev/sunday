"use client";

import { useCan } from "@/components/providers/session-provider";
import { parsePermission } from "@/lib/rbac";

/** Renders children only if the current user holds the "module.action" permission. */
export function Can({
  do: permission,
  children,
  fallback = null,
}: {
  do: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const [module, action] = parsePermission(permission);
  return useCan(module, action) ? <>{children}</> : <>{fallback}</>;
}
