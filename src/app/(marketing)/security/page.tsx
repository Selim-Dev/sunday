import type { Metadata } from "next";
import {
  Lock,
  ShieldCheck,
  FileText,
  Plug,
  Building2,
  UserCog,
  Globe,
  KeyRound,
  Database,
  GitBranch,
  ScrollText,
  BadgeCheck,
  Languages,
} from "lucide-react";
import {
  Container,
  Section,
  SectionHeader,
  FeatureCard,
  FeatureSplit,
  CheckItem,
  Surface,
  IconBadge,
} from "@/features/marketing/components/primitives";
import { PageHero } from "@/features/marketing/components/atmosphere";
import { SecurityHeroVisual } from "@/features/marketing/components/hero-visuals";
import { Reveal } from "@/features/marketing/components/reveal";
import { Faq } from "@/features/marketing/components/faq";
import { CtaBanner } from "@/features/marketing/components/cta-banner";
import { DEMO_HREF, BOOK_HREF } from "@/features/marketing/lib/site";

export const metadata: Metadata = {
  title: "Security & Governance — Sunnyday",
  description:
    "Enterprise control for your workspace environment — role-based access, controlled permissions, a full audit trail, secure configuration, integration readiness, and long-term governance.",
};

const CONTROLS = [
  {
    icon: UserCog,
    title: "Role-based access control",
    description:
      "Granular permissions per role, team, and workspace ensure every person sees and does only what their responsibilities require.",
  },
  {
    icon: Lock,
    title: "Controlled permissions",
    description:
      "Access is governed centrally, with clear boundaries between workspaces, departments, and business units across the organization.",
  },
  {
    icon: FileText,
    title: "Complete audit trail",
    description:
      "Every meaningful action — created, edited, approved, reassigned — is logged with actor, timestamp, and context for a defensible record.",
  },
  {
    icon: Building2,
    title: "Secure configuration",
    description:
      "Workspaces, pipelines, approvals, and dashboards are configured deliberately and validated with your team — never left ad hoc.",
  },
  {
    icon: Plug,
    title: "Integration readiness",
    description:
      "Designed to fit into your environment and connect with the systems you already run, with structured, governed data flow.",
  },
  {
    icon: ShieldCheck,
    title: "Long-term governance",
    description:
      "Governance is built in from day one and scales with you — as teams, regions, and processes grow, control stays intact.",
  },
];

const GOVERNANCE = [
  {
    icon: Database,
    title: "Clear data boundaries",
    body: "Workspaces keep each department, branch, and business unit's data scoped and isolated — visibility follows responsibility.",
  },
  {
    icon: GitBranch,
    title: "Change control",
    body: "Configuration changes move through governed, validated steps so your environment evolves intentionally, never by accident.",
  },
  {
    icon: ScrollText,
    title: "Accountability everywhere",
    body: "A complete activity timeline and audit log make every action attributable, reviewable, and defensible across teams.",
  },
  {
    icon: BadgeCheck,
    title: "Compliance-ready",
    body: "Structured access, logging, and controlled configuration give you the foundations to meet internal and regulatory requirements.",
  },
];

const FAQ_ITEMS = [
  {
    q: "How does access control work across teams and workspaces?",
    a: "Permissions are role-based and scoped to roles, teams, and workspaces. Each workspace can isolate its own members and data, while administrators govern access centrally. People see and act only on the records their responsibilities require — from full-control admins to read-only viewers.",
  },
  {
    q: "What is captured in the audit trail?",
    a: "Every meaningful action is logged with the actor, timestamp, and context — records created, edited, approved, reassigned, or deleted, along with permission and configuration changes. This gives you an accountable, reviewable, and defensible record across the organization.",
  },
  {
    q: "How is our data kept separated between departments?",
    a: "Sunnyday uses workspaces to keep each department, branch, or business unit's data scoped and isolated. Visibility follows responsibility, so teams work within clear boundaries while leaders retain governed, cross-workspace reporting where appropriate.",
  },
  {
    q: "Can we control how the platform is configured over time?",
    a: "Yes. Configuration of workspaces, pipelines, approvals, permissions, and dashboards is deliberate and validated with your team. Changes move through governed steps rather than being applied ad hoc, so your environment evolves intentionally as your organization grows.",
  },
  {
    q: "Is Sunnyday ready to integrate with our existing systems?",
    a: "Sunnyday is designed to fit into your environment and connect with the systems you already run, with structured and governed data flow. Integrations are scoped and validated during implementation so they respect the same access and governance rules as the rest of the platform.",
  },
];

export default function SecurityPage() {
  return (
    <>
      <PageHero
        eyebrow="Security & Governance"
        title="Enterprise control for your workspace environment."
        intro="Sunnyday is designed for organizations that need structured access, governance, configuration control, and responsible implementation."
        primary={{ label: "Discuss Security & Governance", href: BOOK_HREF }}
        secondary={{ label: "Open Demo", href: DEMO_HREF }}
        highlights={["Role-based access", "Full audit trail", "Governed by design"]}
        media={<SecurityHeroVisual />}
      />

      {/* ── Built for responsible enterprise use ──────────────────────── */}
      <Section>
        <Container>
          <Reveal>
            <FeatureSplit
              eyebrow="Built for responsible enterprise use"
              title="Governed by design, from day one."
              intro="Sunnyday is configured with controlled permissions, role-based access, secure configuration, integration readiness, and long-term governance — so trust and control are foundational, not bolted on."
              points={[
                "Permissions scoped to roles, teams, and workspaces",
                "Full audit log of every meaningful action",
                "Governed configuration and structured change control",
                "Ready to integrate with your existing stack",
                "Bilingual EN · AR with complete right-to-left layouts",
              ]}
              visual={
                <Surface title="Access Matrix">
                  <div className="flex items-center gap-3 border-b border-border/60 pb-4">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      <KeyRound className="size-5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="font-display text-sm font-semibold text-foreground">
                        Role-based permissions
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Scoped per role, team &amp; workspace
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {[
                      {
                        role: "Admin",
                        scope: "Full control",
                        t: "bg-[#f7e3df] text-[#bb4334]",
                      },
                      {
                        role: "Sales Manager",
                        scope: "Team & pipeline",
                        t: "bg-[#fbecd9] text-[#b67518]",
                      },
                      {
                        role: "Sales User",
                        scope: "Own records",
                        t: "bg-[#e7f0f5] text-[#2f6b8a]",
                      },
                      {
                        role: "Executive",
                        scope: "Read & reports",
                        t: "bg-[#e7f5ee] text-[#2f7a59]",
                      },
                      {
                        role: "Viewer",
                        scope: "Read-only",
                        t: "bg-secondary text-foreground/70",
                      },
                    ].map((r) => (
                      <div
                        key={r.role}
                        className="flex items-center justify-between rounded-xl border border-border/60 bg-background/50 px-4 py-2.5"
                      >
                        <span className="text-sm font-medium text-foreground">{r.role}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.t}`}
                        >
                          {r.scope}
                        </span>
                      </div>
                    ))}
                  </div>
                </Surface>
              }
            />
          </Reveal>
        </Container>
      </Section>

      {/* ── Controls grid ─────────────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-[#fbf3ec] to-background">
        <Container>
          <Reveal>
            <SectionHeader
              eyebrow="Controls"
              title="The controls enterprises expect."
              intro="A foundation of access, governance, and accountability that holds up across teams, regions, and time — the way responsible enterprise software should."
            />
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CONTROLS.map((c, i) => (
              <Reveal key={c.title} delay={(i % 3) * 80}>
                <FeatureCard {...c} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ── Governance (midnight) ─────────────────────────────────────── */}
      <Section className="relative overflow-hidden bg-primary-deep">
        <div className="from-primary via-primary-deep to-primary-deep absolute inset-0 bg-gradient-to-br" />
        <div className="bg-grid-faint absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-40 right-0 size-[40rem] rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.16)_0%,transparent_62%)] blur-[72px]" />
        <Container className="relative">
          <div className="grid items-start gap-12 lg:grid-cols-2">
            <Reveal>
              <SectionHeader
                tone="dark"
                eyebrow="Governance"
                title="Governance that scales with you."
                intro="As your organization grows, control should hold. Sunnyday keeps data boundaries clear, change governed, accountability complete, and your environment ready for the standards you answer to."
              />
              <ul className="mt-8 space-y-4">
                <CheckItem tone="dark">
                  Visibility and access follow responsibility, by role and workspace
                </CheckItem>
                <CheckItem tone="dark">
                  Configuration changes are validated, not applied ad hoc
                </CheckItem>
                <CheckItem tone="dark">
                  A defensible record of every action across the organization
                </CheckItem>
              </ul>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2">
              {GOVERNANCE.map((item, i) => (
                <Reveal key={item.title} delay={(i % 2) * 90}>
                  <div className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-[#e8a33d]/15 text-[#e8a33d] ring-1 ring-[#e8a33d]/25 ring-inset">
                      <item.icon className="size-5" strokeWidth={1.75} />
                    </span>
                    <h3 className="font-display mt-4 text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-white/60">{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* ── Bilingual / RTL panel ─────────────────────────────────────── */}
      <Section className="bg-gradient-to-b from-background to-[#fbf3ec]">
        <Container>
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-8 text-center shadow-sm sm:p-14">
              <div className="pointer-events-none absolute -top-24 left-1/2 size-[28rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,163,61,0.14)_0%,transparent_62%)] blur-2xl" />
              <div className="relative flex flex-col items-center gap-5">
                <IconBadge icon={Globe} size="lg" tone="amber" />
                <h3 className="font-display max-w-2xl text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Bilingual and ready for the region.
                </h3>
                <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-[1.075rem]">
                  Sunnyday ships with full English and Arabic support and complete
                  right-to-left layouts — so governance, access, and usability
                  extend to every team, in their language. Control should never be
                  lost in translation.
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-4 py-1.5 text-sm font-medium text-foreground/80">
                    <Languages className="size-4 text-[#c2701f]" strokeWidth={1.75} />
                    English · العربية
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-4 py-1.5 text-sm font-medium text-foreground/80">
                    <ShieldCheck className="size-4 text-[#2f7a59]" strokeWidth={1.75} />
                    Full RTL layouts
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* ── FAQ ───────────────────────────────────────────────────────── */}
      <Faq
        eyebrow="Security FAQ"
        title="Questions about access, audit, and governance."
        items={FAQ_ITEMS}
      />

      {/* ── CTA ───────────────────────────────────────────────────────── */}
      <CtaBanner />
    </>
  );
}
