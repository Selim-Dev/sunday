import { NextResponse, type NextRequest } from "next/server";
import { addDays, isValid, startOfMonth, startOfWeek } from "date-fns";
import { getSessionUser } from "@/server/session";
import { scopeFor } from "@/lib/rbac";
import { getLocale } from "@/lib/i18n";
import { dateFnsLocale } from "@/features/goals/period";
import { getCalendar } from "@/features/my-work/api/queries";
import { CALENDAR_KINDS, type AgendaScope } from "@/features/my-work/constants";

/** Same shape + calendar-validity guard as parseAnchorParam, but without the today fallback. */
function parseDateParam(v: string | null): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00`);
  return isValid(d) ? d : null;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const scope: AgendaScope =
    sp.get("scope") === "team" && scopeFor(user.permissions, "task") !== "own" ? "team" : "me";

  const locale = await getLocale();
  const weekStartsOn = dateFnsLocale(locale)?.options?.weekStartsOn ?? 0;

  let from = parseDateParam(sp.get("from"));
  let to = parseDateParam(sp.get("to"));
  if (!from || !to || to < from) {
    // Fall back to the current month grid (fixed 6 rows = 42 days).
    from = startOfWeek(startOfMonth(new Date()), { weekStartsOn });
    to = addDays(from, 41);
  }

  const requested = (sp.get("kinds") ?? "").split(",");
  const kinds = CALENDAR_KINDS.filter((k) => requested.includes(k));

  return NextResponse.json(
    await getCalendar(user, { from, to, scope, kinds: kinds.length ? kinds : CALENDAR_KINDS }),
  );
}
