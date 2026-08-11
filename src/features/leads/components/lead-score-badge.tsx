import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { SCORE_BAND_TONE, type ScoreBand } from "../scoring";

/** Dictionary key (under `leads`) for a score band's localized label. */
const BAND_LABEL_KEY: Record<ScoreBand, "bandHot" | "bandWarm" | "bandCold"> = {
  hot: "bandHot",
  warm: "bandWarm",
  cold: "bandCold",
};

/** Resolve a band label via a client `t()` function (e.g. in client cells/cards). */
export function scoreBandLabel(t: (key: string) => string, band: ScoreBand): string {
  return t(`leads.${BAND_LABEL_KEY[band]}`);
}

export function LeadScoreBadge({
  band,
  score,
  label,
  className,
}: {
  band?: ScoreBand | null;
  score?: number;
  /** Localized band label, resolved by the caller (server: dict, client: t()). */
  label: string;
  className?: string;
}) {
  if (!band) return null;
  const scoreText = score != null ? ` — ${score}` : "";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150",
        SCORE_BAND_TONE[band],
        className,
      )}
      title={score != null ? `${label} · ${score}` : label}
      aria-label={`${label}${scoreText}`}
    >
      {band === "hot" && <Flame className="size-3" aria-hidden="true" />}
      {label}
      {score != null && <span className="tabular opacity-70">{score}</span>}
    </span>
  );
}
