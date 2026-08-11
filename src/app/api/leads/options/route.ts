import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { listLeadOptions } from "@/features/leads/api/queries";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ options: await listLeadOptions(user) });
}
