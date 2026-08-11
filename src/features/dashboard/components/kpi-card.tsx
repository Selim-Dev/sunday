import Link from "next/link";
import { cn } from "@/lib/utils";
import { DeltaChip } from "./delta-chip";
import { Sparkline } from "./sparkline";

/**
 * Analytics KPI tile: uppercase label · mono headline · delta pill · sparkline.
 * Feature-local (the shared StatCard stays untouched for the rest of the app).
 * Values arrive pre-formatted from the server; sparkline data is raw numbers.
 */
export function KpiCard({
  label,
  value,
  hint,
  href,
  accent,
  delta,
  spark,
  sparkColorVar,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
  accent?: boolean;
  delta?: { deltaPct: number | null; caption?: string; newLabel: string };
  spark?: number[];
  sparkColorVar?: string;
}) {
  const inner = (
    <>
      <div className="space-y-1.5 px-4 pt-4">
        <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
          {label}
        </p>
        <p
          className={cn(
            "tabular font-mono text-[28px] leading-none font-semibold",
            accent ? "text-accent" : "text-foreground",
          )}
        >
          {value}
        </p>
        {delta && (
          <DeltaChip deltaPct={delta.deltaPct} caption={delta.caption} newLabel={delta.newLabel} />
        )}
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      </div>
      <div className={cn("mt-auto", spark?.length ? "pt-2" : "pb-4")}>
        {spark && spark.length > 0 && <Sparkline data={spark} colorVar={sparkColorVar} />}
      </div>
    </>
  );

  const shell =
    "ring-foreground/10 bg-card flex flex-col overflow-hidden rounded-xl shadow-sm ring-1";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          shell,
          "hover:border-accent/40 hover:shadow-md focus-visible:ring-ring/50 transition-[transform,box-shadow,border-color] duration-150 ease-out outline-none focus-visible:ring-2 motion-safe:hover:-translate-y-0.5",
        )}
      >
        {inner}
      </Link>
    );
  }
  return <div className={shell}>{inner}</div>;
}
