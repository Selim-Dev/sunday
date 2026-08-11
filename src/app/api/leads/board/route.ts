import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { getLeadBoard } from "@/features/leads/api/queries";

const RESERVED = ["page", "pageSize", "sort", "q"];

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const filters: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((value, key) => {
    if (!RESERVED.includes(key) && value) filters[key] = value;
  });

  const rows = await getLeadBoard(user, filters);
  return NextResponse.json({ rows });
}
