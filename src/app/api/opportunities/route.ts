import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { listOpportunities } from "@/features/opportunities/api/queries";

const RESERVED = ["page", "pageSize", "sort", "q"];

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const filters: Record<string, string> = {};
  sp.forEach((value, key) => {
    if (!RESERVED.includes(key) && value) filters[key] = value;
  });

  const result = await listOpportunities(user, {
    page: Number(sp.get("page") ?? 1),
    pageSize: Number(sp.get("pageSize") ?? 40),
    sort: sp.get("sort") ?? undefined,
    q: sp.get("q") ?? undefined,
    filters,
  });
  return NextResponse.json(result);
}
