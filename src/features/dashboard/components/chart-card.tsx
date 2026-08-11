import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Unified analytics panel — one header grammar for every dashboard/reports card:
 * icon chip · display title · optional caption · optional "view all" link,
 * then a padded body. Presentational only, safe on either side of the RSC line.
 */
export function ChartCard({
  title,
  icon,
  caption,
  badge,
  action,
  toolbar,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  /** Pre-sized lucide icon element, e.g. <TrendingUp className="size-4" />. */
  icon?: React.ReactNode;
  /** Muted context next to the title, e.g. "Trailing 12 months". */
  caption?: string;
  /** Amber count pill next to the title (hidden when 0). */
  badge?: number;
  /** "View all" style link — rendered end-aligned in the header. */
  action?: { href: string; label: string };
  /** Free-form header slot (e.g. a data toggle) rendered before the action. */
  toolbar?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "ring-foreground/10 bg-card flex flex-col overflow-hidden rounded-xl shadow-sm ring-1",
        className,
      )}
    >
      <div className="border-border/70 flex items-center gap-2.5 border-b px-4 py-3">
        {icon && (
          <span
            aria-hidden="true"
            className="bg-surface-sunken text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-lg"
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="font-display flex items-center gap-1.5 truncate text-sm font-semibold tracking-tight">
            {title}
            {badge != null && badge > 0 && (
              <span className="bg-accent/15 text-amber-ink tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold">
                {badge}
              </span>
            )}
          </h3>
          {caption && <p className="text-muted-foreground truncate text-[11px]">{caption}</p>}
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {toolbar}
          {action && (
            <Link
              href={action.href}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 group flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              {action.label}
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
          )}
        </div>
      </div>
      <div className={cn("flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  );
}
