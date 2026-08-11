export type ScoreBand = "hot" | "warm" | "cold";

type ScoreInput = {
  budgetAvailable?: boolean | null;
  decisionMakerIdentified?: boolean | null;
  needIdentified?: boolean | null;
  interestLevel?: string | null;
  estimatedValue?: number | null;
};

/** Lightweight rule-based lead score (0–100) → Hot / Warm / Cold band. */
export function computeLeadScore(l: ScoreInput): { score: number; band: ScoreBand } {
  let s = 0;
  if (l.budgetAvailable) s += 20;
  if (l.decisionMakerIdentified) s += 20;
  if (l.needIdentified) s += 15;
  if (l.interestLevel === "high") s += 25;
  else if (l.interestLevel === "medium") s += 12;
  const value = l.estimatedValue ?? 0;
  if (value >= 50_000) s += 20;
  else if (value >= 10_000) s += 10;

  const score = Math.min(100, s);
  const band: ScoreBand = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
  return { score, band };
}

export const SCORE_BAND_TONE: Record<ScoreBand, string> = {
  hot: "bg-accent/15 text-amber-ink",
  warm: "bg-warning/12 text-warning",
  cold: "bg-muted-foreground/12 text-muted-foreground",
};
