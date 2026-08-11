import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDb } from "@/lib/db";
import { env } from "@/config/env";
import { writeAudit } from "@/lib/audit";
import { User } from "@/features/auth/model/user.model";
import "@/features/auth/model/role.model";
import type { RoleKey } from "@/config/rbac.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: env.SESSION_MAX_AGE },
  secret: env.AUTH_SECRET,
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = String(credentials?.email ?? "").toLowerCase().trim();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        await connectDb();
        const user = await User.findOne({ email })
          .select("+passwordHash")
          .populate<{ roleId: { key: RoleKey } }>("roleId", "key");

        if (!user || !user.isActive || !user.passwordHash) return null;
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        const userId = String(user._id);
        await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
        await writeAudit({
          userId,
          userName: user.name,
          action: "login",
          entityType: "User",
          entityId: userId,
          entityName: user.name,
        });

        return {
          id: userId,
          name: user.name,
          email: user.email,
          roleKey: user.roleId?.key ?? "viewer",
          teamId: user.teamId ? String(user.teamId) : null,
          managerId: user.managerId ? String(user.managerId) : null,
        };
      },
    }),
  ],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.userId = user.id;
        token.roleKey = user.roleKey;
        token.teamId = user.teamId ?? null;
        token.managerId = user.managerId ?? null;
      }
      return token;
    },
    session: ({ session, token }) => {
      session.user.id = (token.userId as string | undefined) ?? "";
      session.user.roleKey = (token.roleKey as RoleKey | undefined) ?? "viewer";
      session.user.teamId = (token.teamId as string | null | undefined) ?? null;
      session.user.managerId = (token.managerId as string | null | undefined) ?? null;
      // `iat` is a standard JWT claim NextAuth stamps; used for password-change revocation.
      session.user.tokenIssuedAt = typeof token.iat === "number" ? token.iat : null;
      return session;
    },
  },
});
