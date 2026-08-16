import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { NOTIFICATION_TYPES } from "@/lib/enums";
import { listNotifications } from "@/features/notifications/api/queries";

// Per-user and always live — see the no-store note in ./count/route.ts.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rawType = req.nextUrl.searchParams.get("type");
  const type =
    rawType && (NOTIFICATION_TYPES as readonly string[]).includes(rawType) ? rawType : undefined;
  const result = await listNotifications(user, {
    page: Number(req.nextUrl.searchParams.get("page") ?? 1),
    type,
  });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
