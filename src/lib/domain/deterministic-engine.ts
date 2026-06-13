import {
  AnalysisSchema,
  type Analysis,
  type AnalyzeRequest,
  type RiskLevel,
  type Sentiment,
  type StressCategory,
} from './schemas';
import { computeStressScore } from './scoring';
import { daysUntilExam, examTimelineAdvice } from './exam';

/**
 * Deterministic, framework-free, PURE rule-based wellness engine.
 *
 * This is the always-available fallback when no Claude API key is configured
 * (and the graceful degradation target when the AI call times out or fails).
 * For the SAME input it ALWAYS produces the SAME output — no randomness, no
 * clock, no I/O. Output shape is IDENTICAL to the AI engine and is validated
 * against `AnalysisSchema` before return.
 *
 * The journal text is treated strictly as data: it is lower-cased and scanned
 * for keywords. No instruction embedded in the text can change behaviour.
 */

// ── Keyword dictionaries (classification logic, not mock data) ───────────────

const CATEGORY_KEYWORDS: Record<
  Exclude<StressCategory, 'other'>,
  readonly string[]
> = {
  'academic-pressure': [
    'syllabus',
    'deadline',
    'marks',
    'percentage',
    'rank',
    'score',
    'grades',
    'backlog',
    'portion',
    'assignment',
    'results',
    'expectations',
    'parents',
    'compare',
    'topper',
    'competition',
  ],
  'exam-anxiety': [
    'exam',
    'test',
    'paper',
    'fear',
    'panic',
    'blank',
    'forget',
    'nervous',
    'anxious',
    'anxiety',
    'mock',
    'cutoff',
    'cant remember',
  ],
  'self-doubt': [
    'not good enough',
    'fail',
    'failure',
    'stupid',
    'worthless',
    'doubt',
    'cant do',
    'give up',
    'hopeless',
    'useless',
    'never',
    'inferior',
  ],
  burnout: [
    'tired',
    'exhausted',
    'drained',
    'no energy',
    'burnt out',
    'burnout',
    'overwhelmed',
    'cant focus',
    'demotivated',
    'monotonous',
    'fatigue',
    'numb',
  ],
  'sleep-deprivation': [
    'sleep',
    'insomnia',
    'awake',
    'no rest',
    'cant sleep',
    'late night',
    'headache',
    'restless',
    '3am',
    'sleepless',
  ],
  'social-isolation': [
    'alone',
    'lonely',
    'no friends',
    'isolated',
    'nobody',
    'withdrawn',
    'avoid people',
    'no one understands',
    'left out',
  ],
};

const NEGATIVE_WORDS: readonly string[] = [
  'stress',
  'stressed',
  'anxious',
  'fear',
  'sad',
  'cry',
  'crying',
  'hopeless',
  'fail',
  'tired',
  'panic',
  'worried',
  'overwhelmed',
  "can't",
  'cant',
  'hate',
  'scared',
  'doubt',
  'lonely',
  'exhausted',
  'pressure',
  'breakdown',
  'depressed',
];

const POSITIVE_WORDS: readonly string[] = [
  'confident',
  'calm',
  'better',
  'happy',
  'hopeful',
  'motivated',
  'good',
  'improved',
  'proud',
  'relaxed',
  'ready',
  'progress',
  'grateful',
  'focused',
];

// ── Tailored support content keyed to the DETECTED state ─────────────────────

const COPING_STRATEGIES: Record<StressCategory, readonly string[]> = {
  'academic-pressure': [
    'Break the syllabus into 25-minute focus blocks and tick off one micro-topic at a time.',
    'List what is in your control (today’s revision) vs not (the final rank) and act only on the first list.',
    'Replace “I must top this” with “I will do my honest best on the next hour”.',
  ],
  'exam-anxiety': [
    'Try box breathing before study: inhale 4s, hold 4s, exhale 4s, hold 4s — repeat 4 times.',
    'Do one full timed mock in exam-like conditions to convert unknown fear into familiar routine.',
    'Write your worry on paper, then write one realistic counter-thought beside it.',
  ],
  'self-doubt': [
    'Recall three past problems you once found impossible and now solve easily — proof you grow.',
    'Talk to yourself as you would to a struggling friend, not as a harsh critic.',
    'Set a “good-enough” bar for today instead of perfection, and meet it.',
  ],
  burnout: [
    'Schedule a real 30-minute break with movement, water, and no screens.',
    'Pick the single most important task today and let the rest wait guilt-free.',
    'Protect 7–8 hours of sleep tonight — rest is part of the preparation, not a reward.',
  ],
  'sleep-deprivation': [
    'Set a fixed wind-down alarm and stop studying 45 minutes before bed.',
    'Keep the phone outside the bed; try slow 4-7-8 breathing to fall asleep.',
    'Avoid caffeine after late afternoon and dim the lights an hour before sleep.',
  ],
  'social-isolation': [
    'Message one person you trust today, even with a short “studying is hard right now”.',
    'Join a short study group or call — shared effort lightens the load.',
    'Schedule one small social moment (a walk, a chai) as a fixed part of your day.',
  ],
  other: [
    'Name the feeling out loud — labelling an emotion measurably reduces its intensity.',
    'Take three slow breaths and write one small next step you can do in 10 minutes.',
    'Step outside for two minutes of fresh air before returning to study.',
  ],
};

const MINDFULNESS: Record<StressCategory, string> = {
  'academic-pressure':
    '5-4-3-2-1 grounding: name 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.',
  'exam-anxiety':
    'Box breathing for 2 minutes: inhale 4s, hold 4s, exhale 4s, hold 4s.',
  'self-doubt':
    'Place a hand on your heart and repeat slowly: “I am learning, and that is enough for today.”',
  burnout:
    'Progressive muscle release: tense your shoulders for 5s, release, and feel the tension drain.',
  'sleep-deprivation':
    '4-7-8 breathing: inhale 4s, hold 7s, exhale 8s — repeat four cycles to settle the body.',
  'social-isolation':
    'Loving-kindness pause: silently wish “may I be at ease” three times, then extend it to a friend.',
  other: 'One mindful minute: close your eyes and follow the full path of a single slow breath.',
};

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
