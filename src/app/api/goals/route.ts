import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { can } from "@/lib/rbac";
import { GOAL_PERIODS, type GoalPeriod } from "@/features/goals/constants";
import { parseAnchorParam } from "@/features/goals/period";
import { listGoalAttainment } from "@/features/goals/api/queries";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.permissions, "goal", "view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const pt = sp.get("periodType");
  const periodType: GoalPeriod =
    pt && (GOAL_PERIODS as readonly string[]).includes(pt) ? (pt as GoalPeriod) : "month";
  const anchor = parseAnchorParam(sp.get("date"));

  return NextResponse.json(await listGoalAttainment(user, { periodType, anchor }));
}
