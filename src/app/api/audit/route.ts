import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { listAudit } from "@/features/audit/api/queries";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.permissions, "audit", "viewAudit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const result = await listAudit({
    page: Number(sp.get("page") ?? 1),
    action: sp.get("action") ?? undefined,
    entityType: sp.get("entityType") ?? undefined,
    q: sp.get("q") ?? undefined,
  });
  return NextResponse.json(result);
}
