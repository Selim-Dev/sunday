import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Sparkles } from "lucide-react";
import {
  Container,
  Section,
  ArrowLink,
  CtaButton,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { ResourcesHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { DEMO_HREF, BOOK_HREF } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Resources — Sunnyday",
  description:
    "Guides, articles, and insights on CRM, workspace management, workflow design, approvals, and enterprise operations.",
};

const CATEGORIES = [
  "Workspace Management",
  "CRM & Customer Management",
  "Approval Workflows",
  "Enterprise Implementation",
  "Operational Visibility",
];

const FEATURED = {
  tag: "Workspace Management",
  title: "What Is an Enterprise Workspace Solution?",
  excerpt:
    "Disconnected tools fragment your data, your processes, and your accountability. A unified workspace brings customers, teams, projects, and approvals into one governed system — so the whole organization works from a single source of truth. Here's what an enterprise workspace really is, why it's becoming the foundation modern organizations build on, and how to evaluate one for your operation.",
};

const ARTICLES = [
  {
    tag: "CRM & Customer Management",
    title: "Why CRM Alone Is Not Enough for Growing Organizations",
    excerpt:
      "How relationship data, projects, and approvals connect to drive real outcomes — and where standalone CRM tools quietly break down as you scale.",
  },
  {
    tag: "Operational Visibility",
    title: "Replacing Spreadsheet-Based Operations With Structured Workspaces",
    excerpt:
      "A practical path from scattered spreadsheets and email threads to governed, visible operations with clear ownership at every step.",
  },
  {
    tag: "Approval Workflows",
    title: "Designing Approval Workflows That Move Fast and Stay Accountable",
    excerpt:
      "Balancing speed and control with structured, multi-step approval chains that carry a complete audit trail without slowing teams down.",
  },
  {
    tag: "Enterprise Implementation",
    title: "Implementing a Workspace Around Your Organization, Not a Template",
    excerpt:
      "The discovery-first approach to rolling out a platform people actually adopt — mapping teams, data, and processes before anything is built.",
  },
  {
    tag: "Operational Visibility",
    title: "From Activity to Decisions: Building Executive-Grade Dashboards",
    excerpt:
      "Turning everyday work into the signals leaders need to act with confidence, without chasing status updates across disconnected systems.",
  },
  {
    tag: "Workspace Management",
    title: "Governing Access Across Departments, Branches, and Business Units",
    excerpt:
      "How role-based permissions and dedicated workspaces let large organizations stay both connected and properly compartmentalized.",
  },
];

export default function ResourcesPage() {
  return (
    <>
      <PageHero
        eyebrow="Resources"
        title="Insights for building better enterprise workspaces."
        intro="Explore guides, articles, and resources on CRM, workspace management, workflow design, approvals, and enterprise operations."
        primary={{ label: "Book a Demo", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={["Guides & playbooks", "Updated regularly", "Built for operators"]}
        media={<ResourcesHeroVisual />}
      />

      {/* ── Category chips ────────────────────────────────────────────── */}
      <Section className="pt-4 sm:pt-6">
        <Container>
          <Reveal>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold tracking-[0.14em] text-[#df6a2b] uppercase">
                Topics
              </span>
              {CATEGORIES.map((c) => (
                <span
                  key={c}
                  className="rounded-full border border-border/70 bg-card px-4 py-2 text-sm font-medium text-foreground/70"
                >
                  {c}
                </span>
              ))}
            </div>
          </Reveal>

          {/* ── Featured article ──────────────────────────────────────── */}
          <Reveal delay={80} className="mt-10">
            <Link
              href={BOOK_HREF}
              className="group block overflow-hidden rounded-3xl border border-border/60 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-30px_rgba(11,27,43,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2"
            >
              <div className="grid items-stretch gap-0 lg:grid-cols-[1.15fr_1fr]">
                <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-12">
                  <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e8a33d]/30 bg-gradient-to-b from-[#fbecd9] to-[#f6ddb8] px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[#c2701f] uppercase">
                    <Sparkles className="size-3.5" />
                    Featured · {FEATURED.tag}
                  </span>
                  <h2 className="font-display mt-5 text-2xl leading-[1.12] font-semibold tracking-tight text-balance text-foreground sm:text-3xl lg:text-[2.4rem] lg:leading-[1.08]">
                    {FEATURED.title}
                  </h2>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">
                    {FEATURED.excerpt}
                  </p>
                  <span className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-[#df6a2b] transition-colors group-hover:text-[#c75a22]">
                    Read article
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>

                {/* Decorative gradient panel */}
                <div className="from-primary via-primary to-primary-deep relative min-h-[16rem] overflow-hidden bg-gradient-to-br lg:min-h-full">
                  <div className="bg-grid-faint absolute inset-0 opacity-40" />
                  <div className="pointer-events-none absolute -top-24 -right-16 size-[24rem] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.30)_0%,transparent_62%)] blur-[64px]" />
                  <div className="relative flex h-full flex-col justify-between p-8 sm:p-10">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-[#e8a33d]/15 text-[#e8a33d] ring-1 ring-[#e8a33d]/25 ring-inset">
                      <BookOpen className="size-6" strokeWidth={1.75} />
                    </span>
                    <div className="mt-8 space-y-3">
                      {[
                        { k: "Unified data", v: "One source of truth" },
                        { k: "Governed access", v: "Role-based by design" },
                        { k: "Operational view", v: "Status without chasing" },
                      ].map((row) => (
                        <div
                          key={row.k}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3"
                        >
                          <span className="text-xs font-medium text-white/55">
                            {row.k}
                          </span>
                          <span className="text-sm font-semibold text-white">
                            {row.v}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </Reveal>
        </Container>
      </Section>

      {/* ── Article grid ──────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background pt-4 sm:pt-6">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <Reveal>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#df6a2b] uppercase">
                Latest
              </p>
              <h2 className="font-display mt-3 max-w-2xl text-[1.95rem] leading-[1.1] font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
                Guides and articles for enterprise teams.
              </h2>
            </Reveal>
            <ArrowLink href={BOOK_HREF} className="shrink-0 pb-2">
              Browse all resources
            </ArrowLink>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ARTICLES.map((a, i) => (
              <Reveal key={a.title} delay={(i % 3) * 80}>
                <Link
                  href={BOOK_HREF}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-border/60 bg-card p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2"
                >
                  <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#df6a2b] uppercase">
                      {a.tag}
                    </p>
                    <h3 className="font-display mt-3 text-lg font-semibold tracking-tight text-foreground">
                      {a.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {a.excerpt}
                    </p>
                  </div>
                  <span className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                    Read article
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Newsletter / stay informed band ───────────────────────────── */}
      <Section className="pt-0">
        <Container>
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-sm sm:p-12">
              <div className="pointer-events-none absolute -top-24 -right-20 -z-0 size-[26rem] rounded-full bg-[radial-gradient(circle,rgba(232,151,78,0.16)_0%,transparent_62%)] blur-[80px]" />
              <div className="relative grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] text-[#df6a2b] uppercase">
                    Stay informed
                  </p>
                  <h2 className="font-display mt-3 text-[1.7rem] leading-[1.12] font-semibold tracking-tight text-balance text-foreground sm:text-[2.1rem]">
                    Enterprise workspace insights, in your inbox.
                  </h2>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">
                    Practical guides on CRM, workflow design, approvals, and
                    operational visibility — written for the teams who run
                    complex organizations. No noise, just substance.
                  </p>
                </div>

                <div className="flex flex-col gap-4 lg:items-end">
                  <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
                    <CtaButton href={BOOK_HREF} withArrow className="shrink-0">
                      Book a Demo
                    </CtaButton>
                    <CtaButton
                      href={DEMO_HREF}
                      variant="ghost"
                      className="shrink-0"
                    >
                      Open Demo
                    </CtaButton>
                  </div>
                  <p className="px-1 text-xs text-pretty text-muted-foreground lg:text-right">
                    Prefer to see it live? Book a demo and we&apos;ll walk you
                    through Sunnyday for your operating model.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>

      <CtaBanner />
    </>
  );
}
