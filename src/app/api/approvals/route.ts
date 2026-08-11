import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { listApprovals } from "@/features/approvals/api/queries";
import type { ApprovalTab } from "@/features/approvals/types";

const TABS: ApprovalTab[] = ["pending", "submitted", "all"];

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const tabParam = sp.get("tab") as ApprovalTab | null;
  const tab = tabParam && TABS.includes(tabParam) ? tabParam : "pending";

  const result = await listApprovals(user, { tab, page: Number(sp.get("page") ?? 1) });
  return NextResponse.json(result);
}
