import {
  AnalysisSchema,
  type Analysis,
  type AnalyzeRequest,
  type RiskLevel,
  type Sentiment,
  type StressCategory,
} from './schemas';
import {
  CATEGORY_KEYWORDS,
  COPING_STRATEGIES,
  MINDFULNESS,
  NEGATIVE_WORDS,
  POSITIVE_WORDS,
} from './engine-content';
import { computeStressScore } from './scoring';
import { daysUntilExam, examTimelineAdvice } from './exam';

/**
 * Deterministic, framework-free, PURE rule-based wellness engine.
 *
 * This is the always-available fallback when no Claude API key is configured
 * (and the graceful degradation target when the AI call times out or fails).
 * For the SAME input it ALWAYS produces the SAME output — no randomness, no
 * clock, no I/O. Output shape is IDENTICAL to the AI engine and is validated
 * against `AnalysisSchema` before return. Keyword/content dictionaries live in
 * `engine-content.ts` to keep this file focused on the classification logic.
 *
 * The journal text is treated strictly as data: it is lower-cased and scanned
 * for keywords. No instruction embedded in the text can change behaviour.
 */

// ── Helpers ──────────────────────────────────────────────────────────────────

function scoreKeywords(
  text: string,
  keywords: readonly string[],
): { score: number; matched: string[] } {
  const matched: string[] = [];
  for (const kw of keywords) {
    if (text.includes(kw)) matched.push(kw);
  }
  return { score: matched.length, matched };
}

function pickEncouragement(risk: RiskLevel, sentiment: Sentiment): string {
  if (risk === 'urgent') {
    return 'You matter, and this moment of pain is not the whole story. Please reach out to someone you trust right now — you do not have to carry this alone.';
  }
  if (risk === 'high') {
    return 'This is a heavy stretch, but heavy is not permanent. One steady step at a time is more than enough today.';
  }
  if (sentiment === 'positive') {
    return 'You are building real momentum — keep honouring the effort you are putting in.';
  }
  return 'Every honest hour of effort counts, even the messy ones. Be as kind to yourself as you would to a friend.';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

// ── Main engine ──────────────────────────────────────────────────────────────

export function analyzeDeterministic(input: AnalyzeRequest): Analysis {
  const text = input.journalBody.toLowerCase();

  // 1) Classify stress category by keyword score.
  let bestCategory: StressCategory = 'other';
  let bestScore = 0;
  const triggerSet = new Set<string>();

  (Object.keys(CATEGORY_KEYWORDS) as Array<keyof typeof CATEGORY_KEYWORDS>).forEach(
    (category) => {
      const { score, matched } = scoreKeywords(text, CATEGORY_KEYWORDS[category]);
      matched.forEach((m) => triggerSet.add(m));
      if (score > bestScore) {
        bestScore = score;
        bestCategory = category;
      }
    },
  );

  // 2) Sentiment from word polarity + mood rating.
  const negHits = scoreKeywords(text, NEGATIVE_WORDS).score;
  const posHits = scoreKeywords(text, POSITIVE_WORDS).score;
  const moodBias = input.moodRating <= 2 ? -2 : input.moodRating >= 4 ? 2 : 0;
  const polarity = posHits - negHits + moodBias;
  const sentiment: Sentiment =
    polarity > 1 ? 'positive' : polarity < -1 ? 'negative' : 'neutral';

  // 3) Risk level from distress signals.
  let riskScore = negHits + bestScore;
  if (input.moodRating <= 2) riskScore += 3;
  else if (input.moodRating === 3) riskScore += 1;
  if (input.sleepHours !== undefined && input.sleepHours < 5) riskScore += 1;
  if (input.studyHours !== undefined && input.studyHours > 12) riskScore += 1;

  const riskLevel: RiskLevel =
    riskScore >= 7 ? 'urgent' : riskScore >= 5 ? 'high' : riskScore >= 2 ? 'medium' : 'low';

  // 4) Confidence: stronger keyword signal → higher confidence (stable, bounded).
  const confidence = clamp(0.4 + bestScore * 0.12 + (negHits + posHits) * 0.03, 0.3, 0.95);

  // 5) Derived, content-aware summary (templated from REAL detected values).
  const moodLabel =
    input.moodRating <= 2 ? 'a low mood' : input.moodRating >= 4 ? 'a fairly steady mood' : 'a mixed mood';
  const categoryLabel = bestCategory.replace(/-/g, ' ');
  const summary = `Student reports ${moodLabel} with signs of ${categoryLabel}; overall sentiment reads ${sentiment}.`.slice(
    0,
    280,
  );

  // Exam-timeline routing: prepend stage-appropriate advice when a date is given.
  const copingStrategies = [...COPING_STRATEGIES[bestCategory]];
  if (input.examDate) {
    const advice = examTimelineAdvice(daysUntilExam(input.examDate));
    if (advice) copingStrategies.unshift(advice);
  }

  const analysis: Analysis = {
    stressCategory: bestCategory,
    riskLevel,
    confidence: Math.round(confidence * 100) / 100,
    sentiment,
    summary,
    stressTriggers: Array.from(triggerSet).slice(0, 12),
    copingStrategies: copingStrategies.slice(0, 6),
    mindfulnessExercise: MINDFULNESS[bestCategory],
    encouragement: pickEncouragement(riskLevel, sentiment),
    crisisFlag: false, // crisis is decided by the dedicated safety layer in the service
    stressScore: computeStressScore({ riskLevel, sentiment, moodRating: input.moodRating }),
    securityCompromiseDetected: false, // set by the firewall layer in the service
  };

  // Validate our own output against the single source of truth.
  return AnalysisSchema.parse(analysis);
}
