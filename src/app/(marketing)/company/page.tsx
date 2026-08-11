import type { Metadata } from "next";
import {
  Compass,
  Target,
  Layers,
  Eye,
  Scale,
  Heart,
  Network,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Container,
  Section,
  SectionHeader,
  IconBadge,
  CtaButton,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { CompanyHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { StatBand } from "@/features/marketing/components/stat-band";
import { Testimonials } from "@/features/marketing/components/testimonials";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { BOOK_HREF, DEMO_HREF } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Company — Sunnyday",
  description:
    "Sunnyday helps organizations work with more clarity, structure, and control — building the workspace layer for the modern enterprise.",
};

const PILLARS = [
  {
    icon: Compass,
    kicker: "Our purpose",
    title: "Build the workspace layer for the modern enterprise.",
    body: "Most organizations don't lack effort — they lack a single place to manage relationships, work, approvals, and decisions. Sunnyday exists to be that layer: the connected system of record that brings the whole business into one governed view.",
  },
  {
    icon: Target,
    kicker: "Our mission",
    title: "Help organizations manage work, relationships, and decisions.",
    body: "We deliver elegant enterprise workspaces designed around real business operations — so teams spend less time fighting disconnected tools and more time moving work forward, with the structure and accountability enterprises require.",
  },
];

const VALUES = [
  {
    icon: Layers,
    title: "Structure over chaos",
    description:
      "Business work should be organized, governed, and easy to follow — not scattered across spreadsheets, inboxes, and single-purpose apps that never quite line up.",
  },
  {
    icon: Eye,
    title: "Clarity for everyone",
    description:
      "From frontline teams to the executive office, everyone should see exactly what matters to them — status, ownership, and what happens next, without chasing updates.",
  },
  {
    icon: Scale,
    title: "Control without friction",
    description:
      "Governance and accountability should make work easier, not slower. Permissions, approvals, and audit trails are built in so the right things happen by default.",
  },
  {
    icon: Heart,
    title: "Built around people",
    description:
      "We design around how organizations actually operate, so the platform feels natural to adopt — intuitive for new joiners and dependable for the teams who run on it daily.",
  },
];

const COMPANY_STATS = [
  { value: "6+", label: "core functions unified in one platform" },
  { value: "2", label: "languages, with full RTL support" },
  { value: "100%", label: "role-based, governed access" },
  { value: "1", label: "workspace for the whole business" },
];

const VISION_CARDS = [
  {
    icon: Network,
    title: "Unify",
    body: "Bring CRM, projects, approvals, and operations into one connected workspace — replacing the patchwork of disconnected tools with a single source of truth.",
  },
  {
    icon: ShieldCheck,
    title: "Govern",
    body: "Make accountability the default. Role-based access, structured approvals, and complete audit trails keep work controlled, compliant, and trusted across the organization.",
  },
  {
    icon: Sparkles,
    title: "Empower",
    body: "Give every team the clarity to act with confidence. When status, ownership, and next steps are obvious, people move faster and leaders make better decisions.",
  },
];

export default function CompanyPage() {
  return (
    <>
      <PageHero
        eyebrow="Company"
        title="We help organizations work with more clarity, structure, and control."
        intro="Sunnyday was created to support organizations that need more than disconnected tools. We believe business work should be easier to manage, easier to understand, and easier to improve."
        primary={{ label: "Book a Demo", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={[
          "Built for the enterprise",
          "Governed by design",
          "Bilingual EN · AR",
        ]}
        media={<CompanyHeroVisual />}
      />

      {/* ── Purpose + Mission ─────────────────────────────────────────── */}
      <Section className="pt-4">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Why we exist"
              title="A clear purpose, and a focused mission."
              intro="Sunnyday started from a simple observation: organizations don't need more apps — they need one place where work, relationships, and decisions come together with structure and control."
            />
          </Reveal>
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {PILLARS.map((p, i) => (
              <Reveal key={p.kicker} delay={i * 90}>
                <div className="ring-gradient flex h-full flex-col rounded-2xl border border-border/60 bg-card p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)]">
                  <IconBadge icon={p.icon} size="lg" />
                  <p className="mt-6 text-xs font-semibold tracking-[0.14em] text-[#df6a2b] uppercase">
                    {p.kicker}
                  </p>
                  <h3 className="font-display mt-2.5 text-2xl font-semibold tracking-tight text-foreground">
                    {p.title}
                  </h3>
                  <p className="mt-3.5 leading-relaxed text-muted-foreground">
                    {p.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Values ────────────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="What we believe"
              title="The principles that shape the product."
              intro="These values aren't a poster on the wall — they're the decisions we make every day about how Sunnyday should look, behave, and feel for the organizations that depend on it."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={(i % 2) * 90}>
                <div className="flex h-full gap-5 rounded-2xl border border-border/60 bg-card p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(11,27,43,0.5)]">
                  <IconBadge icon={v.icon} />
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
                      {v.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {v.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── By the numbers ────────────────────────────────────────────── */}
      <StatBand stats={COMPANY_STATS} />

      {/* ── What we're building toward (midnight) ─────────────────────── */}
      <Section className="relative overflow-hidden bg-primary-deep">
        <div className="from-primary via-primary-deep to-primary-deep absolute inset-0 bg-gradient-to-br" />
        <div className="bg-grid-faint absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-40 right-0 size-[40rem] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.16)_0%,transparent_62%)] blur-[72px]" />
        <Container className="relative">
          <Reveal>
            <SectionHeader
              tone="dark"
              align="center"
              eyebrow="What we're building toward"
              title="One workspace where the whole business runs with clarity."
              intro="Our vision is an enterprise that no longer stitches together tools to understand itself. A place where relationships, work, and decisions are unified, governed, and visible — so every team can move with confidence."
            />
          </Reveal>
          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {VISION_CARDS.map((c, i) => (
              <Reveal key={c.title} delay={(i % 3) * 80}>
                <div className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-7">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-[#e8a33d]/15 text-[#e8a33d] ring-1 ring-[#e8a33d]/25 ring-inset">
                    <c.icon className="size-6" strokeWidth={1.75} />
                  </span>
                  <h3 className="font-display mt-5 text-xl font-semibold tracking-tight text-white">
                    {c.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/60">
                    {c.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={120}>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
              <CtaButton href={BOOK_HREF} variant="primary" withArrow>
                Book a Demo
              </CtaButton>
              <CtaButton href={DEMO_HREF} variant="ghost-dark">
                Open the live demo
              </CtaButton>
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* ── Social proof ──────────────────────────────────────────────── */}
      <Testimonials />

      {/* ── Closing CTA ───────────────────────────────────────────────── */}
      <CtaBanner />
    </>
  );
}
