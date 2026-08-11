import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { globalSearch } from "@/features/search/api/search";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = req.nextUrl.searchParams.get("q") ?? "";
  return NextResponse.json({ hits: await globalSearch(user, q) });
}
