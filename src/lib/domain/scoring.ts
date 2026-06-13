import type { RiskLevel, Sentiment } from './schemas';

/** Clamp helper. */
function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Deterministic 0–100 stress score derived from the analysis. Always present
 * (additive field) and consistent across the AI and deterministic engines, so a
 * numeric severity is available for analytics/triage without a separate model.
 */
export function computeStressScore(args: {
  riskLevel: RiskLevel;
  sentiment: Sentiment;
  moodRating: number;
  crisisFlag?: boolean;
}): number {
  if (args.crisisFlag) return 100;
  const base: Record<RiskLevel, number> = {
    low: 20,
    medium: 45,
    high: 70,
    urgent: 90,
  };
  const sentimentAdj =
    args.sentiment === 'negative' ? 8 : args.sentiment === 'positive' ? -8 : 0;
  const moodAdj = (3 - args.moodRating) * 4; // lower mood → higher score
  return clamp(Math.round(base[args.riskLevel] + sentimentAdj + moodAdj), 0, 100);
}
