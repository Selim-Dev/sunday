import "server-only";
import {
  addDays,
  addWeeks,
  differenceInCalendarDays,
  endOfDay,
  endOfWeek,
  startOfDay,
} from "date-fns";
import { connectDb } from "@/lib/db";
import type { SessionUser } from "@/lib/rbac";
import type {
  AgendaKind,
  AgendaScope,
  BandKey,
  CalendarKind,
  WeekStartsOn,
} from "@/features/my-work/constants";
import type { AgendaItemDTO, CalendarResult, MyWorkResult } from "@/features/my-work/types";
import {
  fetchApprovalItems,
  fetchFollowUpItems,
  fetchOpportunityItems,
  fetchTaskItems,
  resolveCtx,
} from "./agenda";

const KIND_ORDER: Record<AgendaKind, number> = { task: 0, followUp: 1, approval: 2, opportunity: 3 };

function sortAgenda(items: AgendaItemDTO[]): void {
  items.sort((a, b) => {
    const da = a.date ? Date.parse(a.date) : 0;
    const db = b.date ? Date.parse(b.date) : 0;
    if (da !== db) return da - db;
    return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
  });
}

export async function getMyWork(
  user: SessionUser,
  opts: { scope: AgendaScope; includeDone: boolean; weekStartsOn: WeekStartsOn },
): Promise<MyWorkResult> {
  await connectDb();
  const ctx = await resolveCtx(user, opts.scope);
  const [tasks, followUps, approvals] = await Promise.all([
    fetchTaskItems(ctx, { includeDone: opts.includeDone }),
    fetchFollowUpItems(ctx),
    fetchApprovalItems(user),
  ]);
  const items = [...tasks, ...followUps, ...approvals];

  // Banding is purely date-based (server TZ): past-dated done items land in
  // Overdue but render closed client-side — one band function, no special cases.
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const thisWeekEnd = endOfWeek(now, { weekStartsOn: opts.weekStartsOn });
  const nextWeekEnd = endOfWeek(addWeeks(now, 1), { weekStartsOn: opts.weekStartsOn });

  const bandFor = (iso: string | null): BandKey => {
    if (!iso) return "noDate";
    const d = new Date(iso);
    if (d < todayStart) return "overdue";
    if (d <= todayEnd) return "today";
    if (d <= thisWeekEnd) return "thisWeek";
    if (d <= nextWeekEnd) return "nextWeek";
    return "later";
  };

  const bands: Record<BandKey, AgendaItemDTO[]> = {
    overdue: [],
    today: [],
    thisWeek: [],
    nextWeek: [],
    later: [],
    noDate: [],
  };
  for (const item of items) bands[bandFor(item.date)].push(item);
  for (const band of Object.values(bands)) sortAgenda(band);

  return { bands, total: items.length, generatedAt: now.toISOString() };
}

export async function getCalendar(
  user: SessionUser,
  opts: { from: Date; to: Date; scope: AgendaScope; kinds: readonly CalendarKind[] },
): Promise<CalendarResult> {
  await connectDb();
  const ctx = await resolveCtx(user, opts.scope);
  const from = startOfDay(opts.from);
  let to = endOfDay(opts.to);
  // Clamp to the fixed 42-day month grid so a crafted query can't sweep years.
  if (differenceInCalendarDays(to, from) > 41) to = endOfDay(addDays(from, 41));
  const window = { from, to };

  const results = await Promise.all([
    opts.kinds.includes("task") ? fetchTaskItems(ctx, { includeDone: false, window }) : [],
    opts.kinds.includes("followUp") ? fetchFollowUpItems(ctx, { window }) : [],
    opts.kinds.includes("opportunity") ? fetchOpportunityItems(ctx, { window }) : [],
  ]);
  const items = results.flat();
  sortAgenda(items);

  return { items, from: from.toISOString(), to: to.toISOString() };
}
