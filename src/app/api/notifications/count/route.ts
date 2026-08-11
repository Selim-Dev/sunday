import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { unreadCount } from "@/features/notifications/api/queries";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ count: 0 });
  return NextResponse.json({ count: await unreadCount(user) });
}
