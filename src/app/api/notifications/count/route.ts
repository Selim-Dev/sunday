import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { unreadCount } from "@/features/notifications/api/queries";

// Per-user and always live. Without an explicit no-store the response ships with no
// Cache-Control at all, so browsers fall back to heuristic caching and keep replaying
// the same body — the unread badge then looks frozen even though the client is polling.
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  const count = user ? await unreadCount(user) : 0;
  return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
