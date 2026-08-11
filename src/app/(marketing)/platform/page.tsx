import type { Metadata } from "next";
import {
  Building2,
  Users,
  FolderKanban,
  BadgeCheck,
  Workflow,
  BarChart3,
  Bell,
  FileText,
  Calendar,
  Boxes,
  TrendingUp,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  Container,
  Section,
  SectionHeader,
  FeatureCard,
  FeatureSplit,
  Surface,
  CheckItem,
  CtaButton,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { PlatformHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { StatBand } from "@/features/marketing/components/stat-band";
import { Faq } from "@/features/marketing/components/faq";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import {
  DEMO_HREF,
  BOOK_HREF,
  GLOBAL_STATS,
} from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Platform — Sunnyday",
  description:
    "One enterprise workspace for teams, customers, workflows, and decisions — built on a single source of truth with role-based governance and operational visibility.",
};

const CAPABILITIES = [
  {
    icon: Building2,
    title: "Workspace Management",
    description:
      "Dedicated workspaces for departments, branches, and business units — each with its own members, data, and permissions.",
  },
  {
    icon: Users,
    title: "Enterprise CRM",
    description:
      "Leads, contacts, accounts, and a visual opportunity pipeline that give sales and service teams one shared source of truth.",
  },
  {
    icon: FolderKanban,
    title: "Projects & Tasks",
    description:
      "Plans, milestones, tasks, and subtasks keep delivery teams aligned from kickoff through to handover.",
  },
  {
    icon: BadgeCheck,
    title: "Approvals",
    description:
      "Structured, multi-step approval workflows with clear ownership, routing, and an audit trail at every gate.",
  },
  {
    icon: Workflow,
    title: "Automations",
    description:
      "Trigger routine work automatically — assignments, follow-ups, and notifications that keep operations moving.",
  },
  {
    icon: BarChart3,
    title: "Dashboards & Reports",
    description:
      "Operational and executive views that turn day-to-day activity into visibility and faster decisions.",
  },
  {
    icon: Bell,
    title: "Notifications",
    description:
      "Targeted, role-aware alerts so the right people act on the right work at exactly the right time.",
  },
  {
    icon: FileText,
    title: "Documents & Notes",
    description:
      "Attach files, capture notes, and keep full context with every record across the workspace.",
  },
  {
    icon: Calendar,
    title: "Calendar & Activities",
    description:
      "Schedule, track, and follow up on the meetings and activities that move outcomes forward.",
  },
];

export default function PlatformPage() {
  return (
    <>
      <PageHero
        eyebrow="Platform"
        title="One enterprise workspace for teams, customers, workflows, and decisions."
        intro="Sunnyday provides the workspace foundation organizations need to manage business work with structure, visibility, and control."
        primary={{ label: "Book a Platform Demo", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={["One source of truth", "Role-based & governed", "Live in weeks"]}
        media={<PlatformHeroVisual />}
      />

      {/* ── Product showcase row ──────────────────────────────────────── */}
      <Section className="pt-4">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]">
            <Reveal>
              <SectionHeader
                eyebrow="The platform"
                title="A connected system, not a collection of tools."
                intro="Every capability shares the same data, permissions, and governance — so customers, teams, workflows, and decisions all live in one place your whole organization can trust."
              />
              <ul className="mt-8 space-y-4">
                <CheckItem>Customers, projects, and operations on one record model</CheckItem>
                <CheckItem>Role-based access scoped to every workspace and team</CheckItem>
                <CheckItem>Dashboards that roll activity up into clear decisions</CheckItem>
              </ul>
              <div className="mt-9">
                <CtaButton href={DEMO_HREF} variant="dark" withArrow>
                  Open the live demo
                </CtaButton>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="relative">
                <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(circle_at_60%_10%,rgba(232,151,78,0.20),transparent_64%)] blur-2xl" />
                <Surface title="Workspace · Dashboard">
                  {/* stat tiles */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { k: "Pipeline value", v: "SAR 8.65M", up: "12%" },
                      { k: "Open opportunities", v: "12" },
                      { k: "Active projects", v: "27" },
                      { k: "Approvals today", v: "18" },
                    ].map((m) => (
                      <div
                        key={m.k}
                        className="rounded-xl border border-border/60 bg-background/60 p-3.5"
                      >
                        <p className="text-[11px] text-muted-foreground">{m.k}</p>
                        <p className="font-display mt-1 flex items-center gap-1 text-base font-semibold text-foreground tabular-nums">
                          {m.v}
                          {m.up && (
                            <span className="inline-flex items-center text-[10px] font-semibold text-[#2f7a59]">
                              <TrendingUp className="size-3" />
                              {m.up}
                            </span>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* workspace overview */}
                  <div className="mt-5 rounded-xl border border-border/60 bg-background/50 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-foreground">
                        Workspace Overview
                      </p>
                      <span className="rounded-full bg-[#e7f5ee] px-2.5 py-0.5 text-[11px] font-semibold text-[#2f7a59]">
                        On Track
                      </span>
                    </div>
                    <div className="mt-4 space-y-3.5">
                      {[
                        { s: "Sales · Q3 Pipeline", w: 82, p: "bg-[#e7f0f5] text-[#2f6b8a]", l: "Active" },
                        { s: "Operations · Service SLAs", w: 67, p: "bg-[#e7f5ee] text-[#2f7a59]", l: "Healthy" },
                        { s: "Projects · Rollout Plan", w: 54, p: "bg-[#fbecd9] text-[#b67518]", l: "In progress" },
                        { s: "Finance · Approvals Queue", w: 38, p: "bg-[#f7e3df] text-[#bb4334]", l: "Attention" },
                      ].map((row) => (
                        <div key={row.s} className="flex items-center gap-3">
                          <span className="w-44 shrink-0 truncate text-xs text-foreground/80">
                            {row.s}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#0b1b2b] to-[#3b5066]"
                              style={{ width: `${row.w}%` }}
                            />
                          </div>
                          <span
                            className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline ${row.p}`}
                          >
                            {row.l}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Surface>
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      {/* ── Capabilities grid ─────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Capabilities"
              title="Everything your organization runs on, unified."
              intro="Nine core capabilities share one data model, one permission system, and one governance layer — so work flows across teams without silos or handoff gaps."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap, i) => (
              <Reveal key={cap.title} delay={(i % 3) * 80}>
                <FeatureCard {...cap} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Deep dive: Workspace Management ───────────────────────────── */}
      <Section>
        <Container>
          <FeatureSplit
            eyebrow="Workspace Management"
            title="Structure that mirrors your organization."
            intro="Create dedicated workspaces for departments, branches, and business units — each with the right members, data, and permissions, governed centrally yet operated locally."
            points={[
              "Department, branch, and location workspaces",
              "Role-based access scoped per workspace",
              "Centralized governance with local autonomy",
              "Consistent structure across the whole organization",
            ]}
            visual={
              <Surface title="Workspaces">
                <div className="space-y-2.5">
                  {[
                    { n: "Operations", m: "32 members", t: "bg-[#e7f5ee] text-[#2f7a59]", s: "Active" },
                    { n: "Human Resources", m: "18 members", t: "bg-[#fbecd9] text-[#b67518]", s: "Onboarding" },
                    { n: "Riyadh Branch", m: "24 members", t: "bg-[#e7f5ee] text-[#2f7a59]", s: "Active" },
                    { n: "Executive Office", m: "9 members", t: "bg-[#e7f0f5] text-[#2f6b8a]", s: "Active" },
                  ].map((w) => (
                    <div
                      key={w.n}
                      className="flex items-center justify-between rounded-xl border border-border/60 bg-background/50 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground/70">
                          <Boxes className="size-4" />
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">{w.n}</p>
                          <p className="text-xs text-muted-foreground">{w.m}</p>
                        </div>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${w.t}`}>
                        {w.s}
                      </span>
                    </div>
                  ))}
                </div>
              </Surface>
            }
          />
        </Container>
      </Section>

      {/* ── Deep dive: Enterprise CRM ─────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <FeatureSplit
            reverse
            eyebrow="Enterprise CRM"
            title="A single source of truth for every relationship."
            intro="Track leads through qualification, manage accounts and contacts, and move opportunities across a visual pipeline your entire team can see, forecast, and act on."
            points={[
              "Lead capture, assignment, and qualification",
              "Accounts and contacts with full activity history",
              "Visual opportunity pipeline with stages and value",
              "Conversion, forecasting, and win/loss insight",
            ]}
            visual={
              <Surface title="Opportunity Pipeline">
                <div className="space-y-3.5">
                  {[
                    { s: "Proposal Preparation", v: "SAR 3.80M", w: 88 },
                    { s: "Negotiation", v: "SAR 2.10M", w: 62 },
                    { s: "Needs Analysis", v: "SAR 850K", w: 40 },
                    { s: "Qualification", v: "SAR 430K", w: 24 },
                  ].map((row) => (
                    <div key={row.s}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">{row.s}</span>
                        <span className="text-muted-foreground tabular-nums">{row.v}</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f0934e] to-[#df6a2b]"
                          style={{ width: `${row.w}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4">
                  <span className="text-xs text-muted-foreground">Weighted pipeline</span>
                  <span className="font-display text-sm font-semibold text-foreground tabular-nums">
                    SAR 8.65M
                  </span>
                </div>
              </Surface>
            }
          />
        </Container>
      </Section>

      {/* ── Deep dive: Approvals & Governance ─────────────────────────── */}
      <Section>
        <Container>
          <FeatureSplit
            eyebrow="Approvals & Governance"
            title="Decisions move fast — and stay accountable."
            intro="Route work through structured, multi-step approvals with clear ownership at every gate, and keep a complete audit trail of who decided what, and when."
            points={[
              "Configurable multi-step approval chains",
              "Clear ownership and routing at each stage",
              "Complete, immutable audit log",
              "Notifications that keep decisions unblocked",
            ]}
            visual={
              <Surface title="Approval — Annual Maintenance Contract">
                <ol className="space-y-3">
                  {[
                    { who: "Submitted by S. Hassan", st: "Done", c: "text-[#2f7a59]", icon: CheckCircle2 },
                    { who: "Team Lead review", st: "Approved", c: "text-[#2f7a59]", icon: CheckCircle2 },
                    { who: "Finance review", st: "In review", c: "text-[#b67518]", icon: Clock },
                    { who: "Executive sign-off", st: "Pending", c: "text-muted-foreground", icon: Clock },
                  ].map((s, i) => (
                    <li
                      key={s.who}
                      className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/50 px-4 py-3"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground/70">
                        {i + 1}
                      </span>
                      <span className="flex-1 text-sm text-foreground">{s.who}</span>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${s.c}`}>
                        <s.icon className="size-3.5" />
                        {s.st}
                      </span>
                    </li>
                  ))}
                </ol>
              </Surface>
            }
          />
        </Container>
      </Section>

      {/* ── Stat band ─────────────────────────────────────────────────── */}
      <StatBand stats={GLOBAL_STATS} />

      {/* ── FAQ ───────────────────────────────────────────────────────── */}
      <Faq
        eyebrow="Platform FAQ"
        title="Questions about the platform, answered."
        items={[
          {
            q: "Is Sunnyday one platform or several connected products?",
            a: "It is one platform. Workspaces, CRM, projects, approvals, automations, and dashboards share the same data model, permission system, and governance layer — so there are no integrations to maintain between core capabilities.",
          },
          {
            q: "How does access control work across teams and workspaces?",
            a: "Every capability is governed by role-based access scoped to each workspace and team. People see and act only on the records they own or are responsible for, while leadership keeps centralized visibility and control.",
          },
          {
            q: "Can the platform be configured to match how we already operate?",
            a: "Yes. Workspaces, roles, pipeline stages, approval chains, and dashboards are configured around your operating model rather than forced into a fixed template, so the system reflects how your organization actually works.",
          },
          {
            q: "Does it support both English and Arabic?",
            a: "Sunnyday is fully bilingual across English and Arabic with complete right-to-left support, so teams across regions work in the language and layout that fits them.",
          },
          {
            q: "How long does it take to go live?",
            a: "Most organizations are live in weeks, not months. A discovery-first implementation maps your teams, data, and reporting needs up front, then configures and validates the workspace with your team before rollout.",
          },
        ]}
      />

      <CtaBanner />
    </>
  );
}
