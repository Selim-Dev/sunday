import {
  LayoutGrid,
  Users,
  Briefcase,
  FolderKanban,
  CheckSquare,
  BadgeCheck,
  FileText,
  Bell,
  Search,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { cn } from "@/lib/utils";

const NAV = [
  { icon: LayoutGrid, label: "Home", active: true },
  { icon: Briefcase, label: "Workspaces" },
  { icon: Users, label: "Teams" },
  { icon: FolderKanban, label: "Projects" },
  { icon: CheckSquare, label: "Tasks" },
  { icon: BadgeCheck, label: "Approvals" },
  { icon: FileText, label: "Documents" },
];

const STATS = [
  { label: "Active workspaces", value: "24", delta: "+3", accent: true },
  { label: "Members online", value: "46", delta: "+12" },
  { label: "Pending approvals", value: "18", delta: "−5" },
  { label: "Tasks due today", value: "32", delta: "+4" },
];

const OVERVIEW = [
  { team: "Operations", owner: "K. Al-Otaibi", pct: 78, status: "On Track", tone: "info" },
  { team: "HR", owner: "S. Hassan", pct: 54, status: "In Progress", tone: "warn" },
  { team: "Marketing", owner: "L. Chen", pct: 41, status: "At Risk", tone: "risk" },
  { team: "Executive Office", owner: "N. Saleh", pct: 92, status: "On Track", tone: "info" },
] as const;

const STATUS_TONE: Record<string, string> = {
  info: "bg-[#e7f0f5] text-[#2f6b8a]",
  warn: "bg-[#fbecd9] text-[#b67518]",
  risk: "bg-[#f7e3df] text-[#bb4334]",
};

export function AppPreview({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_40px_90px_-40px_rgba(11,27,43,0.6)]",
        className,
      )}
      aria-hidden="true"
    >
      <div className="flex h-[30rem] text-[11px] leading-tight sm:h-[32rem]">
        {/* Sidebar */}
        <aside className="hidden w-44 shrink-0 flex-col bg-sidebar p-3 text-sidebar-foreground sm:flex">
          <div className="mb-5 flex items-center gap-2 px-1.5 pt-1">
            <BrandLogo variant="inverted" className="h-5" />
          </div>
          <nav className="flex flex-col gap-0.5">
            {NAV.map((item) => (
              <span
                key={item.label}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 font-medium",
                  item.active
                    ? "bg-sidebar-accent text-white"
                    : "text-sidebar-foreground/80",
                )}
              >
                <item.icon
                  className={cn(
                    "size-3.5",
                    item.active ? "text-sidebar-primary" : "text-sidebar-foreground/60",
                  )}
                  strokeWidth={1.75}
                />
                {item.label}
              </span>
            ))}
          </nav>
          <div className="mt-auto rounded-lg bg-white/5 p-2.5 ring-1 ring-white/10 ring-inset">
            <p className="text-[10px] font-semibold text-white">Enterprise plan</p>
            <p className="mt-0.5 text-[9px] text-sidebar-foreground/60">
              Governed workspace
            </p>
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col bg-background">
          {/* Topbar */}
          <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
            <div className="flex flex-1 items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-1.5 text-muted-foreground">
              <Search className="size-3" />
              <span className="text-[10px]">Search workspace</span>
            </div>
            <span className="relative flex size-6 items-center justify-center rounded-md border border-border/70 bg-card">
              <Bell className="size-3 text-muted-foreground" />
              <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-[#e8763c]" />
            </span>
            <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-white">
              NS
            </span>
          </div>

          {/* Content */}
          <div className="min-h-0 flex-1 space-y-3 overflow-hidden p-4">
            <div>
              <p className="text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">
                Monday, June 15
              </p>
              <p className="font-display text-base font-semibold text-foreground">
                Good morning, Nora
              </p>
            </div>

            {/* Stat row */}
            <div className="grid grid-cols-4 gap-2">
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className={cn(
                    "rounded-lg border p-2.5",
                    s.accent
                      ? "border-transparent bg-gradient-to-b from-[#f0934e] to-[#df6a2b] text-white"
                      : "border-border/70 bg-card",
                  )}
                >
                  <p
                    className={cn(
                      "text-[8px] font-semibold tracking-wide uppercase",
                      s.accent ? "text-white/80" : "text-muted-foreground",
                    )}
                  >
                    {s.label}
                  </p>
                  <p className="mt-1 flex items-baseline gap-1">
                    <span className="font-display text-lg font-semibold tabular-nums">
                      {s.value}
                    </span>
                    <span
                      className={cn(
                        "text-[8px] font-semibold",
                        s.accent ? "text-white/80" : "text-muted-foreground",
                      )}
                    >
                      {s.delta}
                    </span>
                  </p>
                </div>
              ))}
            </div>

            {/* Workspace overview */}
            <div className="rounded-xl border border-border/70 bg-card p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="font-display text-xs font-semibold text-foreground">
                  Workspace Overview
                </p>
                <span className="text-[9px] font-semibold text-[#df6a2b]">View all</span>
              </div>
              <div className="space-y-2.5">
                {OVERVIEW.map((row) => (
                  <div key={row.team} className="flex items-center gap-3">
                    <div className="w-28 shrink-0">
                      <p className="text-[11px] font-semibold text-foreground">
                        {row.team}
                      </p>
                      <p className="text-[9px] text-muted-foreground">{row.owner}</p>
                    </div>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#f0a868] to-[#df6a2b]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-[9px] font-medium text-muted-foreground tabular-nums">
                      {row.pct}%
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[8px] font-semibold",
                        STATUS_TONE[row.tone],
                      )}
                    >
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
