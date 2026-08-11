import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

export type StatTrend = {
  /** Signed percentage vs the prior period (e.g. 12.4 or -3.1). */
  value: number;
  /** Optional context label, e.g. "vs last month" — already translated. */
  label?: string;
};

export function StatCard({
  label,
  value,
  hint,
  href,
  accent,
  trend,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  accent?: boolean;
  trend?: StatTrend;
}) {
  const up = trend ? trend.value >= 0 : false;
  const TrendIcon = up ? ArrowUpRight : ArrowDownRight;

  const inner = (
    <CardContent className="space-y-1 pt-5">
      <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
        {label}
      </p>
      <p
        className={cn(
          "tabular font-mono text-[28px] leading-none font-semibold",
          accent ? "text-gradient-sunrise" : "text-foreground",
        )}
      >
        {value}
      </p>
      {trend && (
        <p className="flex items-center gap-1 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-medium",
              up ? "text-success" : "text-destructive",
            )}
          >
            <TrendIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="tabular">
              {up ? "+" : ""}
              {trend.value}%
            </span>
          </span>
          {trend.label && <span className="text-muted-foreground">{trend.label}</span>}
        </p>
      )}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </CardContent>
  );

  if (href) {
    return (
      <Card className="transition-colors duration-150 hover:border-accent/40 hover:bg-hover focus-within:ring-2 focus-within:ring-ring">
        <Link href={href} className="rounded-xl outline-none">
          {inner}
        </Link>
      </Card>
    );
  }
  return <Card>{inner}</Card>;
}
