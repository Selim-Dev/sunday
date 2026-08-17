import Link from "next/link";
import {
  Plus,
  TrendingUp,
  ListChecks,
  CalendarClock,
  Activity as ActivityIcon,
  CheckCircle2,
  Briefcase,
  Phone,
  Users,
  Mail,
  MapPin,
  FileText,
  StickyNote,
  ArrowRightLeft,
  UserCog,
  Sparkles,
  Stamp,
  Paperclip,
  CircleDot,
  Goal as GoalIcon,
  type LucideIcon,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { PriorityIndicator } from "@/components/shared/priority-indicator";
import { Can } from "@/components/shared/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isOverdue, isDueToday } from "@/lib/format";
import { getFormat, type ServerFormat } from "@/server/format";
import { humanize } from "@/lib/humanize";
import { recordHref } from "@/lib/routes";
import { getDictionary, getLocale } from "@/lib/i18n";
import { translate } from "@/lib/i18n/translate";
import { OPPORTUNITY_STAGES } from "@/lib/enums";
import { getStatusMeta, type Tone } from "@/config/status";
import { getReportStrings, type ReportStrings } from "./dashboard-i18n";
import { BulletWidget } from "./bullet-widget";
import { ChartCard } from "./chart-card";
import { KpiCard } from "./kpi-card";
import { AreaTrendChart } from "./area-trend-chart";
import { HBarList, type HBarRow } from "./hbar-list";
import type { DashboardData } from "../api/queries";

/* ── helpers ─────────────────────────────────────────────────────────── */

const ACTIVITY_ICON: Record<string, LucideIcon> = {
  call: Phone,
  meeting: Users,
  email: Mail,
  siteVisit: MapPin,
  followUp: CalendarClock,
  proposalReview: FileText,
  internalNote: StickyNote,
  statusChange: ArrowRightLeft,
  stageChange: ArrowRightLeft,
  assignmentChange: UserCog,
  conversion: Sparkles,
  approvalDecision: Stamp,
  attachmentAdded: Paperclip,
  created: Plus,
};

/** Status-tone → chart fill, mirroring the client-side TONE_VAR in bar-widget. */
const TONE_VAR: Record<Tone, string> = {
  sky: "var(--info)",
  goldenrod: "var(--warning)",
  sage: "var(--success)",
  ember: "var(--destructive)",
  steel: "var(--muted-foreground)",
  amber: "var(--accent)",
  verdant: "var(--success)",
  midnight: "var(--primary)",
};

const STAGE_ORDER = new Map<string, number>(
  OPPORTUNITY_STAGES.map((s, i) => [s, i] as [string, number]),
);
const CLOSED_STAGES = new Set(["won", "lost"]);

function entityHref(type: string | null, id: string | null): string | undefined {
  if (!type || !id) return undefined;
  return recordHref(type, id) ?? undefined;
}

const ROW_CLASS =
  "hover:bg-hover focus-visible:ring-ring/50 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none";

/** A "due" pill that flags overdue / due-today follow-ups & tasks. */
function DueLabel({ date, s, fmt }: { date: string; s: ReportStrings; fmt: ServerFormat }) {
  if (isOverdue(date))
    return (
      <span className="text-destructive flex items-center gap-1 text-xs font-medium">
        <span className="bg-destructive size-1.5 rounded-full" aria-hidden />
        {s.overdue}
      </span>
    );
  if (isDueToday(date))
    return <span className="text-amber-ink text-xs font-medium">{s.dueToday}</span>;
  return <span className="text-muted-foreground text-xs">{fmt.date(date)}</span>;
}

function EmptyRow({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      <Icon className="text-muted-foreground/50 size-6" strokeWidth={1.5} />
      <p className="text-sm">{label}</p>
    </div>
  );
}

/* ── dashboard (command center) ──────────────────────────────────────── */

export async function Dashboard({ data }: { data: DashboardData }) {
  const locale = await getLocale();
  const fmt = await getFormat();
  const dict = getDictionary(locale);
  const s = getReportStrings(locale);
  const st = data.stats;

  const overdueMyTasks = data.myTasks.filter((t) => isOverdue(t.dueDate)).length;
  const thisMonth = data.trend.at(-1);

  const openStages = data.opportunitiesByStage
    .filter((d) => !CLOSED_STAGES.has(d.key) && d.value > 0)
    .sort((a, b) => (STAGE_ORDER.get(a.key) ?? 99) - (STAGE_ORDER.get(b.key) ?? 99));
  const stageRows: HBarRow[] = openStages.map((d) => {
    const meta = getStatusMeta("opportunity", d.key);
    return {
      id: d.key,
      label: meta ? translate(dict, meta.labelKey) : humanize(d.key),
      value: d.value,
      valueLabel: fmt.moneyCompact(d.value),
      hint: fmt.number(d.count),
      colorVar: meta ? TONE_VAR[meta.tone] : "var(--chart-1)",
      href: `/opportunities?stage=${d.key}`,
    };
  });

  const revenueTrend = data.trend.map((p) => ({ month: p.month, wonValue: p.wonValue }));

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* ── Greeting + quick actions ──────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">{s.summary}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Can do="lead.create">
            <Button size="sm" variant="outline" render={<Link href="/leads/new" />}>
              <Plus className="size-3.5" />
              {s.newLead}
            </Button>
          </Can>
          <Can do="opportunity.create">
            <Button size="sm" variant="outline" render={<Link href="/opportunities/new" />}>
              <Plus className="size-3.5" />
              {s.newOpportunity}
            </Button>
          </Can>
          <Can do="task.create">
            <Button size="sm" render={<Link href="/tasks/new" />}>
              <Plus className="size-3.5" />
              {s.newTask}
            </Button>
          </Can>
        </div>
      </div>

      {/* ── KPI hero: headline numbers + deltas + sparklines ──────────── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={s.openPipeline}
          value={fmt.moneyCompact(st.pipelineValue)}
          hint={`${s.weightedForecast}: ${fmt.moneyCompact(st.weightedForecast)} · ${fmt.number(st.openOpportunities)} ${s.openOpportunities.toLowerCase()}`}
          href="/opportunities"
          spark={data.trend.map((p) => p.pipelineCreatedValue)}
          sparkColorVar="var(--chart-2)"
        />
        <KpiCard
          label={s.wonThisMonth}
          value={fmt.moneyCompact(st.wonValueThisMonth)}
          accent
          delta={{
            deltaPct: data.deltas.wonValue.deltaPct,
            caption: s.vsPrevMonth,
            newLabel: s.deltaNew,
          }}
          spark={data.trend.map((p) => p.wonValue)}
          sparkColorVar="var(--chart-1)"
        />
        <KpiCard
          label={s.newLeads}
          value={fmt.number(thisMonth?.newLeads ?? 0)}
          href="/leads"
          delta={{
            deltaPct: data.deltas.newLeads.deltaPct,
            caption: s.vsPrevMonth,
            newLabel: s.deltaNew,
          }}
          spark={data.trend.map((p) => p.newLeads)}
          sparkColorVar="var(--chart-3)"
        />
        <KpiCard
          label={s.conversionRate}
          value={`${st.conversionRate}%`}
          hint={`${s.openLeads}: ${fmt.number(st.openLeads)}`}
          href="/leads"
        />
      </div>

      {/* ── Analytics band: revenue trend + pipeline by stage ─────────── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title={s.revenueTrend}
          caption={s.trailing6m}
          icon={<TrendingUp className="size-4" strokeWidth={1.75} />}
          action={{ href: "/reports", label: s.viewAll }}
          className="lg:col-span-2"
        >
          <AreaTrendChart
            data={revenueTrend}
            series={[{ key: "wonValue", name: s.wonInPeriod, colorVar: "var(--chart-1)" }]}
            format="money"
            height={252}
            caption={s.revenueTrend}
          />
        </ChartCard>

        <ChartCard
          title={s.pipelineByStage}
          icon={<Briefcase className="size-4" strokeWidth={1.75} />}
          action={{ href: "/opportunities", label: s.viewAll }}
        >
          {stageRows.length ? (
            <HBarList rows={stageRows} />
          ) : (
            <EmptyRow icon={TrendingUp} label={s.noData} />
          )}
        </ChartCard>
      </div>

      {/* ── Quota attainment ──────────────────────────────────────────── */}
      {data.goals.canView && (
        <ChartCard
          title={dict.goals.quotaTitle}
          icon={<GoalIcon className="size-4" strokeWidth={1.75} />}
          badge={data.goals.rows.filter((g) => g.pace === "behind").length}
          action={{ href: "/goals", label: s.viewAll }}
          bodyClassName="p-3"
        >
          {data.goals.rows.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {data.goals.rows.map((g) => (
                <div key={g.id} className="border-border/60 bg-surface-sunken rounded-lg border p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                      {dict.goals.metric[g.metric]}
                    </span>
                    {g.scope === "team" && (
                      <>
                        <Badge variant="outline">{dict.goals.teamGoal}</Badge>
                        {g.ownerName && (
                          <span className="text-muted-foreground truncate text-xs">
                            {g.ownerName}
                          </span>
                        )}
                      </>
                    )}
                    <span className="ms-auto">
                      <StatusBadge entity="goal" value={g.pace} />
                    </span>
                  </div>
                  <BulletWidget
                    value={g.actual}
                    target={g.target}
                    format={g.metric === "revenueWon" ? "money" : "number"}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <EmptyRow icon={GoalIcon} label={dict.goals.noMonthGoals} />
              {data.goals.canCreate && (
                <Button size="sm" variant="outline" className="mb-4" render={<Link href="/goals" />}>
                  {dict.goals.setTargets}
                </Button>
              )}
            </div>
          )}
        </ChartCard>
      )}

      {/* ── Action center: follow-ups + my tasks ──────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={s.followUpsTitle}
          icon={<CalendarClock className="size-4" strokeWidth={1.75} />}
          badge={data.followUps.length}
          action={{ href: "/leads", label: s.viewAll }}
          bodyClassName="p-2"
        >
          {data.followUps.length ? (
            <ul>
              {data.followUps.map((f) => (
                <li key={f.id}>
                  <Link href={`/leads/${f.id}`} className={ROW_CLASS}>
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block truncate text-sm font-medium">
                        {f.name}
                      </span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {f.companyName}
                      </span>
                    </span>
                    <StatusBadge entity="lead" value={f.status} />
                    <span className="w-20 shrink-0 text-end">
                      <DueLabel date={f.nextFollowUpAt} s={s} fmt={fmt} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow icon={CheckCircle2} label={s.allCaughtUp} />
          )}
        </ChartCard>

        <ChartCard
          title={s.myTasksTitle}
          icon={<ListChecks className="size-4" strokeWidth={1.75} />}
          badge={overdueMyTasks}
          action={{ href: "/tasks", label: s.viewAll }}
          bodyClassName="p-2"
        >
          {data.myTasks.length ? (
            <ul>
              {data.myTasks.map((t) => (
                <li key={t.id}>
                  <Link href={`/tasks/${t.id}`} className={ROW_CLASS}>
                    <PriorityIndicator value={t.priority} showLabel={false} />
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block truncate text-sm font-medium">
                        {t.title}
                      </span>
                      {t.relatedType && (
                        <span className="text-muted-foreground block truncate text-xs">
                          {humanize(t.relatedType)}
                        </span>
                      )}
                    </span>
                    <span className="w-20 shrink-0 text-end">
                      <DueLabel date={t.dueDate} s={s} fmt={fmt} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow icon={CheckCircle2} label={s.noOpenTasks} />
          )}
        </ChartCard>
      </div>

      {/* ── Recent activity + recent opportunities ────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={s.recentActivity}
          icon={<ActivityIcon className="size-4" strokeWidth={1.75} />}
          action={{ href: "/activities", label: s.viewAll }}
          bodyClassName="p-2"
        >
          {data.recentActivity.length ? (
            <ul>
              {data.recentActivity.map((a) => {
                const Icon = ACTIVITY_ICON[a.type] ?? CircleDot;
                const href = entityHref(a.relatedType, a.relatedId);
                const primary = a.subject?.trim() || humanize(a.type);
                const meta = [a.actor?.name, humanize(a.relatedType), fmt.relative(a.occurredAt)]
                  .filter(Boolean)
                  .join(" · ");
                const body = (
                  <>
                    <span className="bg-secondary text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-full">
                      <Icon className="size-3.5" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block truncate text-sm">{primary}</span>
                      <span className="text-muted-foreground block truncate text-xs">{meta}</span>
                    </span>
                  </>
                );
                return (
                  <li key={a.id}>
                    {href ? (
                      <Link href={href} className={ROW_CLASS}>
                        {body}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 rounded-lg px-2 py-2">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyRow icon={ActivityIcon} label={s.noActivity} />
          )}
        </ChartCard>

        <ChartCard
          title={s.recentOpportunities}
          icon={<Briefcase className="size-4" strokeWidth={1.75} />}
          action={{ href: "/opportunities", label: s.viewAll }}
          bodyClassName="p-2"
        >
          {data.recentOpportunities.length ? (
            <ul>
              {data.recentOpportunities.map((o) => (
                <li key={o.id}>
                  <Link href={`/opportunities/${o.id}`} className={ROW_CLASS}>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{o.name}</span>
                    <StatusBadge entity="opportunity" value={o.stage} />
                    <span className="tabular text-foreground w-24 shrink-0 text-end font-mono text-xs font-medium">
                      {fmt.money(o.estimatedValue)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow icon={Briefcase} label={dict.common.noResults} />
          )}
        </ChartCard>
      </div>
    </div>
  );
}
