import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { listOpportunityOptions } from "@/features/opportunities/api/queries";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ options: await listOpportunityOptions(user) });
}
