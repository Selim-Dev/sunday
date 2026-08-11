import type { Metadata } from "next";
import {
  Search,
  PenTool,
  Settings2,
  Rocket,
  GraduationCap,
  CalendarClock,
  Users,
  ShieldCheck,
} from "lucide-react";
import {
  Container,
  Section,
  SectionHeader,
  CheckItem,
  FeatureCard,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { ImplementationHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { StatBand } from "@/features/marketing/components/stat-band";
import { Faq } from "@/features/marketing/components/faq";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { BOOK_HREF, DEMO_HREF } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Implementation — Sunnyday",
  description:
    "Implemented around your organization, not forced into a template — a structured approach that maps your teams, workflows, data, permissions, and reporting.",
};

const STEPS = [
  {
    icon: Search,
    n: "01",
    title: "Discovery",
    description:
      "We map your teams, workflows, data, and reporting needs to understand how your organization actually operates — before anything is built.",
    points: ["Stakeholder interviews", "Process & data mapping", "Success criteria agreed"],
  },
  {
    icon: PenTool,
    n: "02",
    title: "Solution Design",
    description:
      "Workspaces, roles, pipelines, and approval flows are designed around your operating model, not a generic template.",
    points: ["Workspace & team structure", "Roles & permission model", "Pipeline & approval design"],
  },
  {
    icon: Settings2,
    n: "03",
    title: "Configuration",
    description:
      "The platform is configured and validated with your team — dashboards, automations, and migrated data all included.",
    points: ["Hands-on configuration", "Data import & validation", "Dashboards & automations"],
  },
  {
    icon: Rocket,
    n: "04",
    title: "Rollout",
    description:
      "Guided onboarding and training take your organization live with confidence, momentum, and clear ownership.",
    points: ["Onboarding & training", "Go-live support", "Adoption tracking"],
  },
  {
    icon: GraduationCap,
    n: "05",
    title: "Adoption & Support",
    description:
      "Ongoing enablement and governance keep the workspace healthy and trusted as your organization grows and evolves.",
    points: ["Continuous enablement", "Governance reviews", "Long-term partnership"],
  },
];

const EXPECTATIONS = [
  {
    icon: CalendarClock,
    title: "Timeline clarity",
    description:
      "Every phase has a defined scope, owner, and outcome. You always know what's happening this week, what's next, and when you go live.",
  },
  {
    icon: Users,
    title: "Collaborative by design",
    description:
      "Implementation is run with your team, not done to it. Decisions are made together so the configuration reflects how you really work.",
  },
  {
    icon: ShieldCheck,
    title: "Low-disruption rollout",
    description:
      "We phase the transition to protect day-to-day operations — migrating data, training users, and going live without stalling the business.",
  },
];

const STATS = [
  { value: "5", label: "structured phases" },
  { value: "100%", label: "mapped to your workflows" },
  { value: "EN · AR", label: "bilingual onboarding" },
  { value: "Weeks", label: "to first value" },
];

const FAQ_ITEMS = [
  {
    q: "How long does a typical implementation take?",
    a: "Most organizations reach first value within weeks, not months. Timelines depend on the number of teams, the complexity of your workflows, and how much data needs migrating — but every engagement starts with a discovery phase that gives you a clear, phased schedule up front.",
  },
  {
    q: "Can you migrate our existing data?",
    a: "Yes. Data import and validation is a built-in part of the Configuration phase. We map your existing leads, accounts, contacts, projects, and historical records into Sunnyday's structure, then validate the results with your team before go-live so nothing is lost or duplicated.",
  },
  {
    q: "What kind of training and onboarding do you provide?",
    a: "Rollout includes guided onboarding and role-based training so each team learns exactly the parts of the workspace they own. Onboarding is delivered in both English and Arabic with full RTL support, and adoption is tracked so we can support teams that need extra enablement.",
  },
  {
    q: "Who governs configuration and changes after go-live?",
    a: "Permissions, roles, and configuration are governed from day one. After go-live, the Adoption & Support phase includes regular governance reviews so changes stay controlled and auditable as your organization grows, rather than drifting into ad-hoc edits.",
  },
  {
    q: "Is the platform configured around our processes or a fixed template?",
    a: "Around your processes. Solution Design shapes workspaces, pipelines, approval flows, and reporting to match your operating model. You're not forced into a generic template — the implementation maps Sunnyday to the way your organization already works.",
  },
];

export default function ImplementationPage() {
  return (
    <>
      <PageHero
        eyebrow="Implementation"
        title="Implemented around your organization, not forced into a template."
        intro="Sunnyday is delivered through a structured implementation approach that maps your teams, workflows, data, permissions, and reporting needs."
        primary={{ label: "Start an Implementation Discussion", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={["Discovery-first", "Mapped to your model", "Adoption support"]}
        media={<ImplementationHeroVisual />}
      />

      {/* ── Implementation timeline ───────────────────────────────────── */}
      <Section className="pt-4">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Implementation steps"
              title="A clear path from discovery to adoption."
              intro="Each phase is structured and collaborative, so your team always knows what's happening and why — from the first conversation to long-term partnership."
            />
          </Reveal>

          <div className="relative mt-14">
            {/* connecting line behind the badges */}
            <div className="absolute top-0 bottom-0 left-[2.45rem] hidden w-px bg-gradient-to-b from-[#e8a33d]/50 via-border to-transparent lg:block" />
            <div className="space-y-5">
              {STEPS.map((step, i) => (
                <Reveal key={step.n} delay={(i % 3) * 80}>
                  <div className="relative grid gap-6 rounded-2xl border border-border/60 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)] sm:grid-cols-[auto_1fr] sm:p-7 lg:grid-cols-[auto_1.2fr_1fr]">
                    <div className="flex items-center gap-4">
                      <span className="relative z-10 flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-white shadow-[0_10px_28px_-10px_rgba(223,106,43,0.6)] ring-1 ring-inset ring-white/25">
                        <step.icon className="size-6" strokeWidth={1.75} />
                      </span>
                      <span className="font-display text-2xl font-semibold text-foreground/15 sm:hidden lg:block">
                        {step.n}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-semibold tracking-tight text-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                    <ul className="space-y-2.5 sm:col-span-2 lg:col-span-1 lg:border-l lg:border-border/60 lg:pl-6">
                      {step.points.map((p) => (
                        <CheckItem key={p}>{p}</CheckItem>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* ── What to expect ────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="What to expect"
              title="A delivery experience built for enterprise confidence."
              intro="Implementation should feel predictable, collaborative, and safe for the business. Here's what working with the Sunnyday team looks like in practice."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {EXPECTATIONS.map((item, i) => (
              <Reveal key={item.title} delay={(i % 3) * 80}>
                <FeatureCard {...item} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Stat band ─────────────────────────────────────────────────── */}
      <StatBand stats={STATS} />

      {/* ── FAQ ───────────────────────────────────────────────────────── */}
      <Faq
        eyebrow="Implementation FAQ"
        title="Answers before you start."
        items={FAQ_ITEMS}
      />

      <CtaBanner />
    </>
  );
}
