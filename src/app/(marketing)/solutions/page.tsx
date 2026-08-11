import type { Metadata } from "next";
import {
  Users,
  Building2,
  FolderKanban,
  BadgeCheck,
  BarChart3,
  Headphones,
  ArrowRight,
} from "lucide-react";
import {
  Container,
  Section,
  IconBadge,
  SectionHeader,
  CheckItem,
  FeatureSplit,
  Surface,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { SolutionsHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { Testimonials } from "@/features/marketing/components/testimonials";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { BOOK_HREF, DEMO_HREF } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Solutions — Sunnyday",
  description:
    "From sales and customer management to operations, approvals, projects, and executive visibility — Sunnyday delivers solutions for the way organizations actually work.",
};

const SOLUTIONS = [
  {
    icon: Users,
    name: "Enterprise CRM",
    best: "Sales, account, and service teams",
    points: [
      "Leads, contacts & accounts",
      "Visual opportunity pipeline",
      "Forecasting & win tracking",
      "Activities, notes & follow-ups",
    ],
  },
  {
    icon: Building2,
    name: "Workspace Management",
    best: "Departments, branches, business units",
    points: [
      "Dedicated department workspaces",
      "Role-based access per unit",
      "Centralized governance",
      "Consistent structure at scale",
    ],
  },
  {
    icon: FolderKanban,
    name: "Project & Task Management",
    best: "Project managers and delivery teams",
    points: [
      "Plans, milestones & timelines",
      "Tasks, subtasks & dependencies",
      "Clear ownership & due dates",
      "Status rollups & reporting",
    ],
  },
  {
    icon: BadgeCheck,
    name: "Approvals & Operations",
    best: "Operations and back-office teams",
    points: [
      "Multi-step approval workflows",
      "Routing, gates & accountability",
      "Audit trail of every decision",
      "Automations for routine work",
    ],
  },
  {
    icon: BarChart3,
    name: "Executive Visibility",
    best: "Leadership and executive offices",
    points: [
      "Cross-team dashboards",
      "Pipeline & performance reporting",
      "Risk and status at a glance",
      "Decisions backed by real data",
    ],
  },
  {
    icon: Headphones,
    name: "Service & Account Management",
    best: "Customer success and service desks",
    points: [
      "360° account context",
      "Task & follow-up tracking",
      "Notes, documents & history",
      "Notifications that prevent gaps",
    ],
  },
];

const ROLE_ROWS = [
  {
    role: "Sales",
    gets: "Pipeline, leads & forecasts",
    tags: ["CRM", "Opportunities", "Quotas"],
  },
  {
    role: "Operations",
    gets: "Approvals, routing & SLAs",
    tags: ["Approvals", "Automations", "Audit"],
  },
  {
    role: "PMO",
    gets: "Plans, milestones & delivery",
    tags: ["Projects", "Tasks", "Status"],
  },
  {
    role: "Service",
    gets: "Accounts, follow-ups & history",
    tags: ["Accounts", "Tasks", "Notes"],
  },
  {
    role: "Executives",
    gets: "Dashboards, risk & outcomes",
    tags: ["Reports", "Health", "Decisions"],
  },
];

const LIFECYCLE = [
  { step: "Lead", desc: "Captured & qualified in CRM", tint: "info" },
  { step: "Opportunity", desc: "Tracked through the pipeline", tint: "warn" },
  { step: "Project", desc: "Scoped into plans & tasks", tint: "info" },
  { step: "Approval", desc: "Routed for sign-off", tint: "success" },
  { step: "Report", desc: "Rolled up to leadership", tint: "success" },
] as const;

const TINTS = {
  info: "bg-[#e7f0f5] text-[#2f6b8a]",
  success: "bg-[#e7f5ee] text-[#2f7a59]",
  warn: "bg-[#fbecd9] text-[#b67518]",
} as const;

/* Visual: roles → what each team gets */
function RolesVisual() {
  return (
    <Surface title="Built around your teams">
      <div className="space-y-3">
        {ROLE_ROWS.map((row) => (
          <div
            key={row.role}
            className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-foreground">
                {row.role}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{row.gets}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {row.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground/70"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Surface>
  );
}

/* Visual: connected lifecycle flow */
function LifecycleVisual() {
  return (
    <Surface title="One connected lifecycle">
      <div className="space-y-3">
        {LIFECYCLE.map((node, i) => (
          <div key={node.step}>
            <div className="flex items-center gap-3.5 rounded-xl border border-border/60 bg-background/60 p-3.5">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${TINTS[node.tint]}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold text-foreground">
                  {node.step}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{node.desc}</p>
              </div>
              <span
                className={`hidden rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${TINTS[node.tint]}`}
              >
                {node.tint === "warn"
                  ? "In progress"
                  : node.tint === "success"
                    ? "On track"
                    : "Active"}
              </span>
            </div>
            {i < LIFECYCLE.length - 1 && (
              <div className="flex justify-start pl-7">
                <ArrowRight className="my-1 size-3.5 rotate-90 text-[#df6a2b]/60" />
              </div>
            )}
          </div>
        ))}
      </div>
    </Surface>
  );
}

export default function SolutionsPage() {
  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title="Solutions for the way organizations actually work."
        intro="Sunnyday supports the core functions that keep your organization moving — from sales and customer management to operations, approvals, projects, and executive visibility."
        primary={{ label: "Book a Demo", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={["For sales & service", "For operations", "For leadership"]}
        media={<SolutionsHeroVisual />}
      />

      {/* ── Solutions grid ─────────────────────────────────────────────── */}
      <Section className="pt-4">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="By function"
              title="Six solutions, one governed workspace."
              intro="Each Sunnyday solution stands on its own — yet shares the same data, permissions, and reporting fabric. Adopt what you need today and connect the rest as you grow."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.map((sol, i) => (
              <Reveal key={sol.name} delay={(i % 3) * 80}>
                <div className="flex h-full flex-col rounded-2xl border border-border/60 bg-card p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)]">
                  <IconBadge icon={sol.icon} />
                  <p className="mt-5 text-xs font-semibold tracking-[0.14em] text-[#df6a2b] uppercase">
                    Solution
                  </p>
                  <h3 className="font-display mt-2 text-xl font-semibold tracking-tight text-foreground">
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
        </Container>
      </Section>

      {/* ── By team / by role ──────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <FeatureSplit
              eyebrow="By team · by role"
              title="Built for every team that runs the business."
              intro="Sunnyday gives each function exactly what it needs — without splintering into separate tools. Everyone works in the same governed workspace, with role-based views that surface the right work for the right person."
              points={[
                "Sales sees pipeline, leads, and forecasts the moment they log in",
                "Operations gets structured approvals, routing, and audit-ready trails",
                "PMO tracks plans, milestones, and delivery status across every project",
                "Executives see cross-team health, risk, and outcomes in one place",
              ]}
              visual={<RolesVisual />}
            />
          </Reveal>
        </Container>
      </Section>

      {/* ── Connected lifecycle ────────────────────────────────────────── */}
      <Section>
        <Container>
          <Reveal>
            <FeatureSplit
              reverse
              eyebrow="End to end"
              title="From first touch to delivered outcome."
              intro="Because every solution shares the same foundation, work flows naturally from one stage to the next. A lead becomes an opportunity, an opportunity becomes a project, a project moves through approvals — and all of it rolls up to leadership automatically."
              points={[
                "No re-keying between systems — context follows the record",
                "Hand-offs are tracked, owned, and visible to everyone involved",
                "Approvals and sign-offs sit inline, not in a separate inbox",
                "Reporting reflects reality because it is built from the work itself",
              ]}
              visual={<LifecycleVisual />}
            />
          </Reveal>
        </Container>
      </Section>

      {/* ── Social proof ───────────────────────────────────────────────── */}
      <Testimonials />

      {/* ── CTA ────────────────────────────────────────────────────────── */}
      <CtaBanner />
    </>
  );
}
