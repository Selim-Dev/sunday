import { cn } from "@/lib/utils";

/**
 * Period-over-period change pill. The ▲/▼ glyph carries direction (color is
 * never the sole channel); `deltaPct === null` means "no previous baseline"
 * and renders a neutral "new" chip instead of a misleading +∞%.
 */
export function DeltaChip({
  deltaPct,
  caption,
  newLabel,
  className,
}: {
  deltaPct: number | null;
  /** Already-translated context, e.g. "vs last month". */
  caption?: string;
  /** Already-translated label for the null-baseline case, e.g. "new". */
  newLabel: string;
  className?: string;
}) {
  if (deltaPct === null) {
    return (
      <span className={cn("flex items-center gap-1 text-xs", className)}>
        <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 font-medium">
          {newLabel}
        </span>
        {caption && <span className="text-muted-foreground">{caption}</span>}
      </span>
    );
  }

  // Exactly 0% is "no movement" — a neutral chip, never a green ▲ increase.
  const flat = deltaPct === 0;
  const up = deltaPct > 0;
  return (
    <span className={cn("flex items-center gap-1 text-xs", className)}>
      <span
        className={cn(
          "tabular rounded-full px-1.5 py-0.5 font-semibold",
          flat
            ? "bg-muted text-muted-foreground"
            : up
              ? "bg-success/12 text-success"
              : "bg-destructive/12 text-destructive",
        )}
      >
        <span aria-hidden="true">{flat ? "→" : up ? "▲" : "▼"} </span>
        {up ? "+" : ""}
        {deltaPct}%
      </span>
      {caption && <span className="text-muted-foreground">{caption}</span>}
    </span>
  );
}
