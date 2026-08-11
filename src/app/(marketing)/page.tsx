import type { Metadata } from "next";
import Link from "next/link";
import {
  Users,
  FolderKanban,
  BadgeCheck,
  Workflow,
  BarChart3,
  Building2,
  ShieldCheck,
  Bell,
  FileText,
  ArrowUpRight,
  Plane,
  Factory,
  Briefcase,
  Stethoscope,
  GraduationCap,
  Landmark,
  TrendingUp,
} from "lucide-react";
import {
  Container,
  Section,
  Eyebrow,
  SectionHeader,
  CtaButton,
  ArrowLink,
  FeatureCard,
  CheckItem,
  Surface,
} from "@/features/marketing/components/primitives";
import { HeroAtmosphere } from "@/features/marketing/components/atmosphere";
import { AppPreview } from "@/features/marketing/components/app-preview";
import { Reveal } from "@/features/marketing/components/reveal";
import { LogoCloud } from "@/features/marketing/components/logo-cloud";
import { StatBand } from "@/features/marketing/components/stat-band";
import { Testimonials } from "@/features/marketing/components/testimonials";
import { Faq } from "@/features/marketing/components/faq";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { DEMO_HREF, BOOK_HREF, GLOBAL_STATS } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Sunnyday — One workspace for your entire business",
  description:
    "Teams, CRM, projects, approvals, and operations — all in one governed enterprise workspace, designed around how you work.",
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
      "Leads, contacts, accounts, and a visual opportunity pipeline that give sales and service teams a single source of truth.",
  },
  {
    icon: FolderKanban,
    title: "Projects & Tasks",
    description:
      "Plans, milestones, tasks, and subtasks keep delivery teams aligned from kickoff to handover.",
  },
  {
    icon: BadgeCheck,
    title: "Approvals",
    description:
      "Structured, multi-step approval workflows with clear ownership, audit trails, and accountability at every gate.",
  },
  {
    icon: Workflow,
    title: "Automations",
    description:
      "Trigger routine work automatically — assignments, follow-ups, and notifications that keep operations moving.",
  },
  {
    icon: BarChart3,
    title: "Operational Visibility",
    description:
      "Dashboards and reports that turn day-to-day activity into executive-grade visibility and faster decisions.",
  },
];

const SOLUTIONS = [
  {
    name: "Enterprise CRM",
    best: "Sales, account, and service teams",
    points: ["Leads & opportunities", "Account & contact management", "Pipeline & forecasting"],
  },
  {
    name: "Workspace Management",
    best: "Departments, branches, business units",
    points: ["Department workspaces", "Role-based access", "Centralized governance"],
  },
  {
    name: "Project & Task Management",
    best: "Project managers and delivery teams",
    points: ["Plans & milestones", "Tasks & subtasks", "Status & reporting"],
  },
];

const STEPS = [
  { n: "01", title: "Discovery", description: "We map your teams, workflows, data, and reporting needs before anything is built." },
  { n: "02", title: "Solution Design", description: "Workspaces, roles, and processes are shaped around your operating model — not a template." },
  { n: "03", title: "Configuration", description: "Permissions, pipelines, approvals, and dashboards are configured and validated with your team." },
  { n: "04", title: "Rollout", description: "Guided onboarding, training, and adoption support take your organization live with confidence." },
];

const INDUSTRIES = [
  { icon: Briefcase, label: "Professional Services" },
  { icon: Plane, label: "Aviation & Airport Services" },
  { icon: Building2, label: "Facility Management" },
  { icon: Factory, label: "Industrial & Manufacturing" },
  { icon: Landmark, label: "Government & Public Sector" },
  { icon: Stethoscope, label: "Healthcare Operations" },
  { icon: GraduationCap, label: "Education & Training" },
  { icon: Users, label: "Enterprise Operations" },
];

const RESOURCES = [
  { tag: "Workspace Management", title: "What Is an Enterprise Workspace Solution?" },
  { tag: "CRM & Customer Management", title: "Why CRM Alone Is Not Enough for Growing Organizations" },
  { tag: "Operational Visibility", title: "How to Replace Spreadsheet-Based Operations With Structured Workspaces" },
];

export default function HomePage() {
  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-24">
        <HeroAtmosphere />
        <Container>
          <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.1fr]">
            <div className="flex flex-col items-start">
              <Eyebrow>Enterprise Workspace &amp; CRM</Eyebrow>
              <h1 className="font-display mt-6 text-[2.7rem] leading-[1.04] font-semibold tracking-tight text-balance text-foreground sm:text-6xl">
                One workspace for your{" "}
                <span className="text-gradient-sunrise">entire business</span>.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
                Teams, CRM, projects, approvals, and operations — all in one
                place, designed around how you work. Sunnyday gives enterprises
                the structure, visibility, and control disconnected tools
                can&apos;t.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <CtaButton href={BOOK_HREF} withArrow>
                  Book a Demo
                </CtaButton>
                <CtaButton href={DEMO_HREF} variant="ghost">
                  Open Demo
                </CtaButton>
              </div>
              <ul className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-2.5">
                <CheckItem>Role-based &amp; governed</CheckItem>
                <CheckItem>Bilingual EN · AR</CheckItem>
                <CheckItem>Live in weeks, not months</CheckItem>
              </ul>
            </div>

            {/* Floating product preview in a device frame */}
            <div className="relative">
              <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[2.5rem] bg-[radial-gradient(circle_at_70%_0%,rgba(232,151,78,0.22),transparent_60%)] blur-2xl" />
              <div className="ring-gradient overflow-hidden rounded-[1.25rem] border border-border/60 bg-card shadow-[0_50px_110px_-50px_rgba(11,27,43,0.65)] lg:rotate-[0.5deg]">
                <div className="flex items-center gap-2 border-b border-border/60 bg-secondary/60 px-4 py-2.5">
                  <span className="flex gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#e0675f]" />
                    <span className="size-2.5 rounded-full bg-[#e8b84b]" />
                    <span className="size-2.5 rounded-full bg-[#5bb98c]" />
                  </span>
                  <span className="mx-auto flex items-center gap-1.5 rounded-md bg-card px-3 py-1 text-[10px] text-muted-foreground shadow-sm">
                    <ShieldCheck className="size-3 text-[#3f8f6b]" />
                    app.sunnyday.work/dashboard
                  </span>
                </div>
                <AppPreview className="rounded-none border-0 shadow-none" />
              </div>

              {/* Floating accent chips */}
              <div className="absolute -bottom-5 -left-5 hidden rounded-xl border border-border/70 bg-card px-4 py-3 shadow-lg sm:block">
                <p className="text-[10px] font-medium text-muted-foreground">Pipeline value</p>
                <p className="font-display flex items-center gap-1.5 text-base font-semibold text-foreground tabular-nums">
                  SAR 8.65M
                  <span className="inline-flex items-center text-[11px] font-semibold text-[#3f8f6b]">
                    <TrendingUp className="size-3" /> 12%
                  </span>
                </p>
              </div>
              <div className="absolute -top-4 -right-3 hidden rounded-xl border border-border/70 bg-card px-3.5 py-2.5 shadow-lg sm:block">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <span className="size-1.5 rounded-full bg-[#3f8f6b]" />
                  18 approvals routed today
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ── Proof marquee ─────────────────────────────────────────────── */}
      <LogoCloud />

      {/* ── Capabilities ──────────────────────────────────────────────── */}
      <Section>
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Platform"
              title="Everything your organization runs on, unified."
              intro="Sunnyday replaces a patchwork of spreadsheets and single-purpose tools with one connected workspace for customers, teams, workflows, and decisions."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap, i) => (
              <Reveal key={cap.title} delay={(i % 3) * 80}>
                <FeatureCard {...cap} className="h-full" />
              </Reveal>
            ))}
          </div>
          <div className="mt-10">
            <ArrowLink href="/platform">Explore the platform</ArrowLink>
          </div>
        </Container>
      </Section>

      {/* ── Solutions ─────────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Solutions"
              title="Solutions for the way organizations actually work."
              intro="From sales and customer management to operations, approvals, projects, HR, and executive visibility — Sunnyday supports the core functions that keep your organization moving."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {SOLUTIONS.map((sol, i) => (
              <Reveal key={sol.name} delay={i * 80}>
                <div className="flex h-full flex-col rounded-2xl border border-border/60 bg-card p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)]">
                  <p className="text-xs font-semibold tracking-[0.14em] text-[#df6a2b] uppercase">
                    Solution
                  </p>
                  <h3 className="font-display mt-3 text-xl font-semibold tracking-tight text-foreground">
                    {sol.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground/80">Best for:</span>{" "}
                    {sol.best}
                  </p>
                  <ul className="mt-5 space-y-3 border-t border-border/60 pt-5">
                    {sol.points.map((p) => (
                      <CheckItem key={p}>{p}</CheckItem>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-10">
            <ArrowLink href="/solutions">See all solutions</ArrowLink>
          </div>
        </Container>
      </Section>

      {/* ── Visibility / control split ────────────────────────────────── */}
      <Section>
        <Container>
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <Reveal>
              <SectionHeader
                eyebrow="Operational Visibility"
                title="Turn everyday activity into decisions you can trust."
                intro="Every lead, task, approval, and project rolls up into clear dashboards — so leaders see status, risk, and progress without chasing updates."
              />
              <ul className="mt-8 space-y-4">
                <CheckItem>Real-time pipeline, workload, and approval status across every team</CheckItem>
                <CheckItem>Role-based dashboards that show each person exactly what they own</CheckItem>
                <CheckItem>Full activity timeline and audit log for accountability</CheckItem>
                <CheckItem>Notifications and follow-ups so nothing falls through the cracks</CheckItem>
              </ul>
              <div className="mt-9">
                <CtaButton href={DEMO_HREF} variant="dark" withArrow>
                  Open the live demo
                </CtaButton>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="relative">
                <div className="pointer-events-none absolute -inset-5 -z-10 rounded-[2rem] bg-[radial-gradient(circle_at_30%_20%,rgba(59,126,161,0.16),transparent_60%)] blur-2xl" />
                <Surface>
                  <div className="flex items-center justify-between">
                    <p className="font-display text-base font-semibold text-foreground">Pipeline Health</p>
                    <span className="rounded-full bg-[#e7f5ee] px-2.5 py-1 text-xs font-semibold text-[#2f7a59]">
                      On Track
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {[
                      { k: "Pipeline value", v: "SAR 8.65M" },
                      { k: "Won this quarter", v: "SAR 480K" },
                      { k: "Open opportunities", v: "12" },
                      { k: "Overdue tasks", v: "1" },
                    ].map((m) => (
                      <div key={m.k} className="rounded-xl border border-border/60 bg-background/60 p-4">
                        <p className="text-xs text-muted-foreground">{m.k}</p>
                        <p className="font-display mt-1 text-lg font-semibold text-foreground tabular-nums">
                          {m.v}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 space-y-3">
                    {[
                      { s: "Proposal Preparation", w: 82 },
                      { s: "Negotiation", w: 64 },
                      { s: "Needs Analysis", w: 48 },
                    ].map((row) => (
                      <div key={row.s} className="flex items-center gap-3">
                        <span className="w-40 shrink-0 text-xs text-muted-foreground">{row.s}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0b1b2b] to-[#3b5066]"
                            style={{ width: `${row.w}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Surface>
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      {/* ── Stat band ─────────────────────────────────────────────────── */}
      <StatBand stats={GLOBAL_STATS} />

      {/* ── Implementation ────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-background to-[#fbf3ec]">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Implementation"
              title="Implemented around your organization, not forced into a template."
              intro="Sunnyday is delivered through a structured implementation approach that maps your teams, workflows, data, permissions, and reporting needs."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={(i % 4) * 70}>
                <div className="relative h-full rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
                  <span className="font-display flex size-10 items-center justify-center rounded-full bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-sm font-semibold text-white shadow-md">
                    {step.n}
                  </span>
                  <h3 className="font-display mt-4 text-lg font-semibold tracking-tight text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-10">
            <ArrowLink href="/implementation">See how implementation works</ArrowLink>
          </div>
        </Container>
      </Section>

      {/* ── Security & Governance (midnight) ──────────────────────────── */}
      <Section className="relative overflow-hidden bg-primary-deep">
        <div className="from-primary via-primary-deep to-primary-deep absolute inset-0 bg-gradient-to-br" />
        <div className="bg-grid-faint absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-40 right-0 size-[40rem] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.16)_0%,transparent_62%)] blur-[72px]" />
        <Container className="relative">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal>
              <SectionHeader
                tone="dark"
                eyebrow="Security &amp; Governance"
                title="Enterprise control for your workspace environment."
                intro="Sunnyday is configured with controlled permissions, role-based access, secure configuration, integration readiness, and long-term governance from day one."
              />
              <div className="mt-9">
                <CtaButton href="/security" variant="primary" withArrow>
                  Explore security &amp; governance
                </CtaButton>
              </div>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, title: "Role-based access", body: "Granular permissions per role, team, and workspace." },
                { icon: FileText, title: "Audit trail", body: "Every action is logged for full accountability." },
                { icon: Building2, title: "Controlled configuration", body: "Changes are governed and validated, not ad hoc." },
                { icon: Bell, title: "Responsible by design", body: "Built for compliant, enterprise-grade operation." },
              ].map((item, i) => (
                <Reveal key={item.title} delay={(i % 2) * 90}>
                  <div className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-[#e8a33d]/15 text-[#e8a33d] ring-1 ring-[#e8a33d]/25 ring-inset">
                      <item.icon className="size-5" strokeWidth={1.75} />
                    </span>
                    <h3 className="font-display mt-4 text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-sm text-white/60">{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* ── Industries ────────────────────────────────────────────────── */}
      <Section>
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Industries"
              title="Adaptable to different industries and operating models."
              intro="Sunnyday can be configured for organizations that need structured customer management, internal workflows, approvals, projects, and operational visibility."
            />
          </Reveal>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {INDUSTRIES.map((ind, i) => (
              <Reveal key={ind.label} delay={(i % 4) * 60}>
                <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm transition-colors hover:border-[#e8a33d]/40">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#fbecd9] text-[#c2701f]">
                    <ind.icon className="size-4.5" strokeWidth={1.75} />
                  </span>
                  <span className="text-sm font-medium text-foreground">{ind.label}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-10">
            <ArrowLink href="/industries">View all industries</ArrowLink>
          </div>
        </Container>
      </Section>

      {/* ── Resources ─────────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <Reveal>
              <SectionHeader
                eyebrow="Resources"
                title="Insights for building better enterprise workspaces."
                className="max-w-2xl"
              />
            </Reveal>
            <ArrowLink href="/resources" className="shrink-0 pb-2">
              Browse all resources
            </ArrowLink>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {RESOURCES.map((r, i) => (
              <Reveal key={r.title} delay={i * 80}>
                <Link
                  href="/resources"
                  className="group flex h-full flex-col justify-between rounded-2xl border border-border/60 bg-card p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2"
                >
                  <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#df6a2b] uppercase">
                      {r.tag}
                    </p>
                    <h3 className="font-display mt-3 text-lg font-semibold tracking-tight text-foreground">
                      {r.title}
                    </h3>
                  </div>
                  <span className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    Article
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Social proof + FAQ + CTA ──────────────────────────────────── */}
      <Testimonials />
      <Faq />
      <CtaBanner />
    </>
  );
}
