import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { listSavedViews } from "@/features/views/api/queries";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const moduleParam = new URL(req.url).searchParams.get("module");
  if (!moduleParam) return NextResponse.json({ views: [] });
  return NextResponse.json({ views: await listSavedViews(user, moduleParam) });
}
