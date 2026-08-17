import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { TrackRecent } from "@/components/shared/track-recent";

/** Shared detail scaffold: midnight-tinted header band + main column + side rail. */
export function RecordDetailLayout({
  title,
  subtitle,
  badges,
  actions,
  children,
  side,
  track,
}: {
  title: string;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  side?: React.ReactNode;
  /** When set, records this detail visit into the sidebar "recent items" list. */
  track?: { type: string; id: string };
}) {
  return (
    <div>
      {track && <TrackRecent type={track.type} id={track.id} label={title} />}
      <div className="border-border bg-surface-sunken border-b">
        <div className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="font-display text-foreground text-2xl font-semibold">{title}</h1>
            {subtitle && <p className="text-muted-foreground text-sm">{subtitle}</p>}
            {badges && <div className="flex flex-wrap items-center gap-2 pt-1">{badges}</div>}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 lg:sticky lg:top-4">{actions}</div>
          )}
        </div>
      </div>

      <div className="grid gap-4 p-6 lg:grid-cols-3">
        {/* Without a side rail the main column takes the full width — a 2-of-3 column
            would otherwise leave a dead gutter where the rail used to be. */}
        <div className={cn("space-y-4", side ? "lg:col-span-2" : "lg:col-span-3")}>{children}</div>
        {side && <div className="space-y-4">{side}</div>}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardContent className="pt-5">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            {title}
          </span>
          {action}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

export function FieldRow({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-muted-foreground text-[11px] tracking-wide uppercase">{label}</span>
      <span className="min-w-0 truncate text-sm">
        {value ?? <span className="text-muted-foreground/60">—</span>}
      </span>
    </div>
  );
}
