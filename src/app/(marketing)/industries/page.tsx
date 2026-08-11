import type { Metadata } from "next";
import {
  Briefcase,
  Plane,
  Building2,
  Factory,
  Landmark,
  Stethoscope,
  GraduationCap,
  ShoppingBag,
  PlaneTakeoff,
} from "lucide-react";
import {
  Container,
  Section,
  SectionHeader,
  IconBadge,
  FeatureSplit,
  Surface,
  CtaButton,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { IndustriesHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { StatBand } from "@/features/marketing/components/stat-band";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { BOOK_HREF, DEMO_HREF, GLOBAL_STATS } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Industries — Sunnyday",
  description:
    "Adaptable to different industries, departments, and operating models — structured customer management, internal workflows, approvals, projects, and operational visibility.",
};

const INDUSTRIES = [
  {
    icon: Briefcase,
    name: "Professional Services",
    description:
      "Manage clients, engagements, and delivery teams with clear pipelines, structured approvals, and project visibility from proposal to handover.",
  },
  {
    icon: Plane,
    name: "Aviation & Airport Services",
    description:
      "Coordinate operations across teams, terminals, and locations with governed workspaces and accountable, auditable workflows.",
  },
  {
    icon: Building2,
    name: "Facility Management",
    description:
      "Track requests, work orders, and approvals across sites with full operational visibility and clear ownership at every step.",
  },
  {
    icon: Factory,
    name: "Industrial & Manufacturing",
    description:
      "Structure customer accounts, opportunities, and internal processes around how production and fulfillment actually run.",
  },
  {
    icon: Landmark,
    name: "Government & Public Sector",
    description:
      "Run structured, auditable workflows with role-based access, controlled configuration, and long-term governance.",
  },
  {
    icon: Stethoscope,
    name: "Healthcare Operations",
    description:
      "Organize teams, approvals, and administrative work with the control and accountability regulated environments demand.",
  },
  {
    icon: GraduationCap,
    name: "Education & Training",
    description:
      "Manage programs, relationships, enrollment pipelines, and operational tasks in one connected, bilingual workspace.",
  },
  {
    icon: ShoppingBag,
    name: "Retail & Distribution",
    description:
      "Bring branches, accounts, and pipelines together with consistent structure and centralized governance at scale.",
  },
];

export default function IndustriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Industries"
        title="Adaptable to different industries, departments, and operating models."
        intro="Sunnyday can be configured for organizations that need structured customer management, internal workflows, approvals, projects, and operational visibility."
        primary={{ label: "Book a Demo", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={["Configured, not templated", "Multi-branch ready", "Governed at scale"]}
        media={<IndustriesHeroVisual />}
      />

      {/* ── Industries grid ───────────────────────────────────────────── */}
      <Section className="pt-4">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Sectors we serve"
              title="One platform, shaped to how your sector operates."
              intro="The same core capabilities — CRM, workspaces, projects, approvals, and visibility — configured around the language, structure, and governance each industry requires."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRIES.map((ind, i) => (
              <Reveal key={ind.name} delay={(i % 4) * 70}>
                <div className="ring-gradient group flex h-full flex-col gap-4 rounded-2xl border border-border/60 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)]">
                  <IconBadge icon={ind.icon} size="lg" tone="amber" />
                  <div className="space-y-2">
                    <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
                      {ind.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {ind.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Spotlight 1 — Aviation & Airport Services ─────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <FeatureSplit
              eyebrow="Aviation & Airport Services"
              title="Coordinate complex operations across teams and terminals."
              intro="Aviation and ground-handling teams run on shift work, service requests, and hard accountability. Sunnyday turns that into governed workspaces where every request, assignment, and approval has a clear owner and an audit trail."
              points={[
                "Service request intake routed to the right station, shift, and team automatically",
                "Multi-branch workspaces for terminals, lounges, and ground operations",
                "Approval gates for resourcing, exceptions, and compliance sign-off",
                "Live dashboards that surface delays, SLA risk, and open work in real time",
              ]}
              visual={
                <Surface title="Ground Operations — Terminal 2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-foreground">Active service requests</p>
                    <span className="rounded-full bg-[#e7f5ee] px-2.5 py-1 text-xs font-semibold text-[#2f7a59]">
                      SLA On Track
                    </span>
                  </div>
                  <div className="mt-5 space-y-3">
                    {[
                      {
                        ref: "GH-2041",
                        task: "Aircraft turnaround — Gate B7",
                        pill: "In Progress",
                        cls: "bg-[#e7f0f5] text-[#2f6b8a]",
                      },
                      {
                        ref: "GH-2044",
                        task: "Baggage handling — Carousel 4",
                        pill: "Approved",
                        cls: "bg-[#e7f5ee] text-[#2f7a59]",
                      },
                      {
                        ref: "GH-2048",
                        task: "De-icing exception — Stand 12",
                        pill: "At Risk",
                        cls: "bg-[#f7e3df] text-[#bb4334]",
                      },
                      {
                        ref: "GH-2051",
                        task: "Crew transport — Lounge A",
                        pill: "Pending",
                        cls: "bg-[#fbecd9] text-[#b67518]",
                      },
                    ].map((row) => (
                      <div
                        key={row.ref}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 p-3.5"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fbecd9] text-[#c2701f]">
                          <PlaneTakeoff className="size-4" strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{row.task}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{row.ref}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${row.cls}`}
                        >
                          {row.pill}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border/60 pt-5">
                    {[
                      { k: "Open", v: "14" },
                      { k: "On time", v: "96%" },
                      { k: "Approvals", v: "5" },
                    ].map((m) => (
                      <div key={m.k} className="text-center">
                        <p className="font-display text-lg font-semibold text-foreground tabular-nums">
                          {m.v}
                        </p>
                        <p className="text-xs text-muted-foreground">{m.k}</p>
                      </div>
                    ))}
                  </div>
                </Surface>
              }
            />
          </Reveal>
        </Container>
      </Section>

      {/* ── Spotlight 2 — Professional Services ───────────────────────── */}
      <Section>
        <Container>
          <FeatureSplit
            reverse
            eyebrow="Professional Services"
            title="From first conversation to final invoice, in one workspace."
            intro="Consultancies and agencies juggle pipelines, engagements, and delivery teams across many clients at once. Sunnyday connects the sales pipeline to live projects so leadership always sees where revenue and delivery stand."
            points={[
              "A visual opportunity pipeline that mirrors your real sales stages",
              "Engagements that convert won deals into staffed, milestone-driven projects",
              "Approval workflows for proposals, scope changes, and resourcing",
              "Utilization and pipeline dashboards for partners and practice leads",
            ]}
            visual={
              <Surface title="Engagement Pipeline">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">Q2 forecast</p>
                  <span className="rounded-full bg-[#e7f0f5] px-2.5 py-1 text-xs font-semibold text-[#2f6b8a]">
                    Weighted
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {[
                    { k: "Pipeline value", v: "SAR 6.20M" },
                    { k: "Weighted", v: "SAR 3.85M" },
                    { k: "Active engagements", v: "9" },
                    { k: "Utilization", v: "84%" },
                  ].map((m) => (
                    <div
                      key={m.k}
                      className="rounded-xl border border-border/60 bg-background/60 p-4"
                    >
                      <p className="text-xs text-muted-foreground">{m.k}</p>
                      <p className="font-display mt-1 text-lg font-semibold text-foreground tabular-nums">
                        {m.v}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 space-y-3 border-t border-border/60 pt-5">
                  {[
                    { s: "Proposal Sent", w: 88 },
                    { s: "In Negotiation", w: 61 },
                    { s: "Qualified Lead", w: 42 },
                    { s: "Discovery", w: 28 },
                  ].map((row) => (
                    <div key={row.s} className="flex items-center gap-3">
                      <span className="w-32 shrink-0 text-xs text-muted-foreground">{row.s}</span>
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
            }
          />
        </Container>
      </Section>

      {/* ── Configured for you ────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-background to-[#fbf3ec]">
        <Container>
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-8 text-center shadow-sm sm:p-14">
              <div className="pointer-events-none absolute -top-24 left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,151,78,0.16)_0%,transparent_62%)] blur-2xl" />
              <div className="relative flex flex-col items-center">
                <SectionHeader
                  align="center"
                  eyebrow="Configured for you"
                  title="Don't see your industry? Sunnyday adapts."
                  intro="The platform is configured around your teams, workflows, data, permissions, and reporting needs — never forced into a fixed template. If your organization runs on structured work, customers, approvals, and accountability, Sunnyday fits the way you already operate."
                  className="items-center"
                />
                <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                  <CtaButton href={BOOK_HREF} withArrow>
                    Book a Demo
                  </CtaButton>
                  <CtaButton href={DEMO_HREF} variant="ghost">
                    Open the live demo
                  </CtaButton>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* ── Stat band ─────────────────────────────────────────────────── */}
      <StatBand stats={GLOBAL_STATS} />

      <CtaBanner />
    </>
  );
}
