import type { DefaultSession } from "next-auth";
import type { RoleKey } from "@/config/rbac.config";

declare module "next-auth" {
  interface User {
    roleKey?: RoleKey;
    teamId?: string | null;
    managerId?: string | null;
  }
  interface Session {
    user: {
      id: string;
      roleKey: RoleKey;
      teamId: string | null;
      managerId: string | null;
      /** JWT issued-at (epoch seconds) — compared against passwordChangedAt to revoke stale sessions. */
      tokenIssuedAt: number | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    roleKey?: RoleKey;
    teamId?: string | null;
    managerId?: string | null;
  }
}
