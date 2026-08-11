import type { Metadata } from "next";
import {
  CalendarCheck,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
  Clock,
  Lock,
} from "lucide-react";
import {
  Container,
  Eyebrow,
  IconBadge,
  CheckItem,
  QuoteCard,
} from "@/features/marketing/components/primitives";
import { HeroAtmosphere } from "@/features/marketing/components/atmosphere";
import { DemoForm } from "@/features/marketing/components/demo-form";
import { Reveal } from "@/features/marketing/components/reveal";
import { PROOF_LOGOS } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Book a Demo — Sunnyday",
  description:
    "See how Sunnyday brings CRM, projects, approvals, and operations into one governed enterprise workspace. Book a personalized walkthrough mapped to your teams.",
};

const HIGHLIGHTS = [
  {
    icon: MonitorPlay,
    title: "A guided, tailored walkthrough",
    body: "Not a generic product tour. We map the platform to your teams, workflows, data, and reporting needs before the call.",
  },
  {
    icon: CalendarCheck,
    title: "Thirty focused minutes, on your schedule",
    body: "A short, high-signal session with someone who understands enterprise operations — no slideware, just the working product.",
  },
  {
    icon: ShieldCheck,
    title: "Built for governance from day one",
    body: "See role-based access, audit trails, controlled configuration, and the security posture your organization expects.",
  },
];

export default function BookADemoPage() {
  return (
    <section className="relative isolate overflow-hidden pt-32 pb-24 sm:pt-40">
      <HeroAtmosphere />
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          {/* ── Left rail ──────────────────────────────────────────── */}
          <div className="lg:sticky lg:top-28">
            <Eyebrow>Book a Demo</Eyebrow>
            <h1 className="font-display mt-6 text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:leading-[1.05]">
              See Sunnyday mapped to your{" "}
              <span className="text-gradient-sunrise">organization</span>.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-pretty text-muted-foreground">
              One workspace for teams, CRM, projects, approvals, and operations.
              Tell us a little about how your organization works and we&apos;ll
              tailor a walkthrough to the outcomes that matter to you.
            </p>

            {/* Highlight rows */}
            <div className="mt-10 space-y-5">
              {HIGHLIGHTS.map((h, i) => (
                <Reveal key={h.title} delay={i * 80}>
                  <div className="flex gap-4">
                    <IconBadge icon={h.icon} tone="amber" />
                    <div className="pt-0.5">
                      <p className="font-display text-base font-semibold tracking-tight text-foreground">
                        {h.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {h.body}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            {/* "Prefer to look around first?" card */}
            <Reveal delay={120}>
              <div className="mt-9 rounded-2xl border border-border/70 bg-card/70 p-5 shadow-sm backdrop-blur">
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Sparkles className="size-4 text-[#df6a2b]" />
                  Prefer to look around first?
                </p>
                <ul className="mt-3 space-y-2.5">
                  <CheckItem>Explore the live, fully seeded demo workspace instantly</CheckItem>
                  <CheckItem>No setup or sales call — jump straight into the dashboard</CheckItem>
                </ul>
                <p className="mt-4 border-t border-border/60 pt-4 text-xs leading-relaxed text-muted-foreground">
                  The demo runs on sample data so you can click through pipelines,
                  approvals, and reports freely — nothing you do is saved or shared.
                </p>
              </div>
            </Reveal>

            {/* Trust signals */}
            <Reveal delay={160}>
              <ul className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5">
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="size-4 text-[#c2701f]" strokeWidth={1.75} />
                  Reply within one business day
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock className="size-4 text-[#c2701f]" strokeWidth={1.75} />
                  Your details stay private
                </li>
              </ul>
            </Reveal>

            {/* Trust quote */}
            <Reveal delay={200}>
              <div className="mt-9">
                <QuoteCard
                  quote="The demo was the moment it clicked. Instead of a feature list, they showed our actual approval flow running end to end — we signed the following week."
                  name="Layla Al-Harbi"
                  role="Director of Operations, Meridian Group"
                  initials="LA"
                />
              </div>
            </Reveal>

            {/* Proof strip */}
            <Reveal delay={240}>
              <div className="mt-9">
                <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground/70 uppercase">
                  Trusted by operations teams at
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {PROOF_LOGOS.slice(0, 5).map((name) => (
                    <span
                      key={name}
                      className="font-display text-sm font-semibold text-foreground/45"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          {/* ── Form ───────────────────────────────────────────────── */}
          <DemoForm />
        </div>
      </Container>
    </section>
  );
}
