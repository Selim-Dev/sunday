import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { listLeadForms } from "@/features/forms/api/queries";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.permissions, "admin", "manageSettings")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json(await listLeadForms(user));
}
