"use server";

import { signOut } from "@/lib/auth";

export async function logout() {
  // Clear the session cookie but let the client handle navigation so the
  // redirect reliably reaches the browser (server-thrown redirects from a
  // fire-and-forget onClick don't navigate the client).
  await signOut({ redirect: false });
}
