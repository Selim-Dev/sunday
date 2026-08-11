import {
  Building2,
  Users,
  FolderKanban,
  BadgeCheck,
  Workflow,
  BarChart3,
  Headphones,
  Briefcase,
  Plane,
  Factory,
  Landmark,
  BookOpen,
  FileText,
  ShieldCheck,
  Check,
  TrendingUp,
} from "lucide-react";
import { Surface } from "./primitives";
import { cn } from "@/lib/utils";

/* ── shared bits ─────────────────────────────────────────────────────── */

const PILL = {
  info: "bg-[#e7f0f5] text-[#2f6b8a]",
  success: "bg-[#e7f5ee] text-[#2f7a59]",
  warn: "bg-[#fbecd9] text-[#b67518]",
  risk: "bg-[#f7e3df] text-[#bb4334]",
  neutral: "bg-secondary text-foreground/65",
} as const;

function Pill({ tone, children }: { tone: keyof typeof PILL; children: React.ReactNode }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", PILL[tone])}>
      {children}
    </span>
  );
}

function FloatChip({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "absolute z-10 hidden rounded-xl border border-border/70 bg-card px-3.5 py-2.5 shadow-lg lg:block",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="relative">{children}</div>;
}

/* ── Platform ────────────────────────────────────────────────────────── */

const PLATFORM_MODULES = [
  { icon: Building2, label: "Workspaces" },
  { icon: Users, label: "CRM" },
  { icon: FolderKanban, label: "Projects" },
  { icon: BadgeCheck, label: "Approvals" },
  { icon: Workflow, label: "Automations" },
  { icon: BarChart3, label: "Reports" },
];

export function PlatformHeroVisual() {
  return (
    <Frame>
      <Surface title="Sunnyday · Workspace">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { k: "Workspaces", v: "24", accent: true },
            { k: "Members", v: "312" },
            { k: "Approvals", v: "18" },
          ].map((s) => (
            <div
              key={s.k}
              className={cn(
                "rounded-xl border p-3",
                s.accent
                  ? "border-transparent bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-white"
                  : "border-border/60 bg-background/60",
              )}
            >
              <p className={cn("text-[10px] font-medium", s.accent ? "text-white/80" : "text-muted-foreground")}>
                {s.k}
              </p>
              <p className="font-display mt-1 text-xl font-semibold tabular-nums">{s.v}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground/70 uppercase">
          Modules
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {PLATFORM_MODULES.map((m) => (
            <div
              key={m.label}
              className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-background/50 px-3 py-2.5"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-[#fbecd9] text-[#c2701f]">
                <m.icon className="size-4" strokeWidth={1.75} />
              </span>
              <span className="text-sm font-medium text-foreground">{m.label}</span>
            </div>
          ))}
        </div>
      </Surface>
      <FloatChip className="-bottom-5 -left-5">
        <p className="text-[10px] font-medium text-muted-foreground">Pipeline value</p>
        <p className="font-display flex items-center gap-1.5 text-sm font-semibold text-foreground tabular-nums">
          SAR 8.65M
          <span className="inline-flex items-center text-[11px] font-semibold text-[#3f8f6b]">
            <TrendingUp className="size-3" /> 12%
          </span>
        </p>
      </FloatChip>
    </Frame>
  );
}

/* ── Solutions ───────────────────────────────────────────────────────── */

const SOLUTIONS_ROWS = [
  { icon: Users, name: "Enterprise CRM", tag: "Sales & service", active: true },
  { icon: Building2, name: "Workspace Management", tag: "Departments" },
  { icon: FolderKanban, name: "Project & Task Mgmt", tag: "Delivery teams" },
  { icon: BadgeCheck, name: "Approvals & Operations", tag: "Back-office" },
  { icon: BarChart3, name: "Executive Visibility", tag: "Leadership" },
  { icon: Headphones, name: "Service & Accounts", tag: "Customer success" },
];

export function SolutionsHeroVisual() {
  return (
    <Frame>
      <Surface title="Solutions">
        <div className="space-y-2">
          {SOLUTIONS_ROWS.map((r) => (
            <div
              key={r.name}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3.5 py-2.5",
                r.active
                  ? "border-[#e8a33d]/40 bg-gradient-to-r from-[#fbf1e7] to-card"
                  : "border-border/60 bg-background/50",
              )}
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg",
                  r.active ? "bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-white" : "bg-[#fbecd9] text-[#c2701f]",
                )}
              >
                <r.icon className="size-4" strokeWidth={1.75} />
              </span>
              <span className="flex-1 text-sm font-medium text-foreground">{r.name}</span>
              <Pill tone={r.active ? "warn" : "neutral"}>{r.tag}</Pill>
            </div>
          ))}
        </div>
      </Surface>
    </Frame>
  );
}

/* ── Industries ──────────────────────────────────────────────────────── */

const INDUSTRY_TILES = [
  { icon: Plane, active: true },
  { icon: Briefcase },
  { icon: Building2 },
  { icon: Factory },
  { icon: Landmark },
];

export function IndustriesHeroVisual() {
  return (
    <Frame>
      <Surface title="Configured for your sector">
        <div className="flex gap-2">
          {INDUSTRY_TILES.map((t, i) => (
            <span
              key={i}
              className={cn(
                "flex size-10 flex-1 items-center justify-center rounded-xl border",
                t.active
                  ? "border-[#e8a33d]/45 bg-gradient-to-b from-[#fbecd9] to-[#f6ddb8] text-[#c2701f]"
                  : "border-border/60 bg-background/50 text-muted-foreground",
              )}
            >
              <t.icon className="size-4.5" strokeWidth={1.75} />
            </span>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-border/60 bg-background/50 p-4">
          <p className="text-xs font-semibold text-foreground">Aviation &amp; Airport Services</p>
          <div className="mt-3 space-y-2.5">
            {[
              { k: "Workspaces", v: "Terminals & lounges" },
              { k: "Approvals", v: "Resourcing & exceptions" },
              { k: "Dashboards", v: "SLA, delays & open work" },
            ].map((row) => (
              <div key={row.k} className="flex items-center gap-2.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-[#e7f5ee]">
                  <Check className="size-3 text-[#2f7a59]" strokeWidth={3} />
                </span>
                <span className="w-24 shrink-0 text-[11px] font-medium text-muted-foreground">{row.k}</span>
                <span className="text-xs font-medium text-foreground">{row.v}</span>
              </div>
            ))}
          </div>
        </div>
      </Surface>
      <FloatChip className="-bottom-5 -left-5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <span className="size-1.5 rounded-full bg-[#3f8f6b]" />
          Configured, not templated
        </p>
      </FloatChip>
    </Frame>
  );
}

/* ── Implementation ──────────────────────────────────────────────────── */

const IMPL_STEPS = [
  { n: "01", label: "Discovery", state: "done" },
  { n: "02", label: "Solution Design", state: "done" },
  { n: "03", label: "Configuration", state: "active" },
  { n: "04", label: "Rollout", state: "todo" },
  { n: "05", label: "Adoption & Support", state: "todo" },
] as const;

export function ImplementationHeroVisual() {
  return (
    <Frame>
      <Surface title="Implementation plan">
        <ol className="relative space-y-3.5">
          <span className="absolute top-2 bottom-2 left-[0.92rem] w-px bg-border" />
          {IMPL_STEPS.map((s) => (
            <li key={s.n} className="relative flex items-center gap-3.5">
              <span
                className={cn(
                  "relative z-10 flex size-[1.85rem] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                  s.state === "done" && "bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-white shadow-sm",
                  s.state === "active" &&
                    "border-2 border-[#df6a2b] bg-card text-[#df6a2b] ring-4 ring-[#df6a2b]/12",
                  s.state === "todo" && "border border-border bg-background text-muted-foreground",
                )}
              >
                {s.state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : s.n}
              </span>
              <span
                className={cn(
                  "flex-1 text-sm font-medium",
                  s.state === "todo" ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {s.label}
              </span>
              {s.state === "done" && <Pill tone="success">Complete</Pill>}
              {s.state === "active" && <Pill tone="warn">In progress</Pill>}
            </li>
          ))}
        </ol>
      </Surface>
    </Frame>
  );
}

/* ── Security ────────────────────────────────────────────────────────── */

const ROLES = [
  { role: "Admin", scope: "Full control", tone: "risk" },
  { role: "Sales Manager", scope: "Team & pipeline", tone: "warn" },
  { role: "Sales User", scope: "Own records", tone: "info" },
  { role: "Executive", scope: "Read & reports", tone: "success" },
  { role: "Viewer", scope: "Read-only", tone: "neutral" },
] as const;

export function SecurityHeroVisual() {
  return (
    <Frame>
      <Surface title="Access & Governance">
        <div className="space-y-2">
          {ROLES.map((r) => (
            <div
              key={r.role}
              className="flex items-center justify-between rounded-xl border border-border/60 bg-background/50 px-3.5 py-2.5"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-secondary text-foreground/60">
                  <ShieldCheck className="size-4" strokeWidth={1.75} />
                </span>
                <span className="text-sm font-medium text-foreground">{r.role}</span>
              </span>
              <Pill tone={r.tone}>{r.scope}</Pill>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5 text-[11px]">
          <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
            <FileText className="size-3.5 text-[#c2701f]" />
            Audit trail
          </span>
          <span className="font-semibold text-foreground tabular-nums">1,284 events today</span>
        </div>
      </Surface>
      <FloatChip className="-bottom-5 -left-5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <ShieldCheck className="size-3.5 text-[#3f8f6b]" />
          Governed by design
        </p>
      </FloatChip>
    </Frame>
  );
}

/* ── Resources ───────────────────────────────────────────────────────── */

const RES_ROWS = [
  { tag: "CRM", title: "Why CRM alone isn't enough" },
  { tag: "Operations", title: "From spreadsheets to workspaces" },
  { tag: "Approvals", title: "Fast, accountable approval flows" },
];

export function ResourcesHeroVisual() {
  return (
    <Frame>
      <Surface title="Resource library">
        <div className="rounded-xl border border-[#e8a33d]/35 bg-gradient-to-r from-[#fbf1e7] to-card p-4">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#c2701f] uppercase">
            <BookOpen className="size-3" />
            Featured · Workspace
          </span>
          <p className="font-display mt-2 text-sm font-semibold text-foreground">
            What is an enterprise workspace solution?
          </p>
        </div>
        <div className="mt-3 space-y-2">
          {RES_ROWS.map((r) => (
            <div
              key={r.title}
              className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/50 px-3.5 py-2.5"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-[#fbecd9] text-[#c2701f]">
                <FileText className="size-3.5" strokeWidth={1.75} />
              </span>
              <span className="flex-1 text-xs font-medium text-foreground">{r.title}</span>
              <Pill tone="neutral">{r.tag}</Pill>
            </div>
          ))}
        </div>
      </Surface>
    </Frame>
  );
}

/* ── Company ─────────────────────────────────────────────────────────── */

export function CompanyHeroVisual() {
  return (
    <Frame>
      <Surface title="Sunnyday">
        <p className="text-sm leading-relaxed text-foreground/80">
          One governed workspace for relationships, work, approvals, and
          decisions — built around how organizations actually operate.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {[
            { v: "6+", k: "core functions" },
            { v: "2", k: "languages · RTL" },
            { v: "100%", k: "governed access" },
            { v: "1", k: "unified workspace" },
          ].map((s) => (
            <div key={s.k} className="rounded-xl border border-border/60 bg-background/50 p-3.5">
              <p className="font-display text-xl font-semibold text-foreground tabular-nums">{s.v}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{s.k}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Structure", "Clarity", "Control", "People"].map((t) => (
            <span
              key={t}
              className="rounded-full border border-border/60 bg-card px-2.5 py-1 text-[11px] font-medium text-foreground/65"
            >
              {t}
            </span>
          ))}
        </div>
      </Surface>
    </Frame>
  );
}
