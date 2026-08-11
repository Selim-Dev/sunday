import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/server/session";
import { scopeFor } from "@/lib/rbac";
import { getLocale } from "@/lib/i18n";
import { dateFnsLocale } from "@/features/goals/period";
import { getMyWork } from "@/features/my-work/api/queries";
import type { AgendaScope } from "@/features/my-work/constants";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  // Team scope is only meaningful when the user's task scope exceeds "own";
  // each source additionally degrades independently (defense in depth).
  const scope: AgendaScope =
    sp.get("scope") === "team" && scopeFor(user.permissions, "task") !== "own" ? "team" : "me";
  const done = sp.get("done");
  const includeDone = done === "1" || done === "true";

  const locale = await getLocale();
  const weekStartsOn = dateFnsLocale(locale)?.options?.weekStartsOn ?? 0;

  return NextResponse.json(await getMyWork(user, { scope, includeDone, weekStartsOn }));
}
