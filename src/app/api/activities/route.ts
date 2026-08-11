import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { listActivities } from "@/features/activities/api/global";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const result = await listActivities(user, {
    page: Number(sp.get("page") ?? 1),
    pageSize: Number(sp.get("pageSize") ?? 40),
    type: sp.get("type") ?? undefined,
  });
  return NextResponse.json(result);
}
