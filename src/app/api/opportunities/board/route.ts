import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { getOpportunityBoard } from "@/features/opportunities/api/queries";

const RESERVED = ["page", "pageSize", "sort", "q"];

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const filters: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((value, key) => {
    if (!RESERVED.includes(key) && value) filters[key] = value;
  });

  const rows = await getOpportunityBoard(user, filters);
  return NextResponse.json({ rows });
}
