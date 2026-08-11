import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/session";
import { findContactDuplicates } from "@/features/contacts/api/queries";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email") ?? undefined;
  const mobile = searchParams.get("mobile") ?? undefined;
  const excludeId = searchParams.get("excludeId") ?? undefined;
  const matches = await findContactDuplicates(user, email, mobile, excludeId);
  return NextResponse.json({ matches });
}
