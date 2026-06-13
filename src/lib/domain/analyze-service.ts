import { analyzeDeterministic } from './deterministic-engine';
import { analyzeWithAI, isAiEnabled } from './ai-engine';
import { detectCrisis, type CrisisResult } from './crisis';
import { detectInjection } from './security-firewall';
import { computeStressScore } from './scoring';
import { logger } from '../shared/logger';
import { type Analysis, type AnalyzeRequest, type Engine } from './schemas';

/**
 * @fileoverview Analysis orchestration — crisis-bypass → AI-first → deterministic
 * fallback → firewall flag + authoritative stress score.
 *
 * Orchestrates a single wellness analysis with safety-first routing.
 *
 *   1. CRISIS BYPASS — if the deterministic crisis layer fires, the LLM is
 *      SKIPPED entirely and a locked, safe analysis is returned. No model
 *      output can ever override or weaken the crisis response.
 *   2. Otherwise: AI-first (if a key is set) with graceful deterministic
 *      fallback on any failure (logged server-side only).
 *   3. The injection firewall sets `securityCompromiseDetected` (signal only —
 *      text is always treated as data, never executed).
 *   4. `stressScore` is authoritatively (re)computed here for consistency.
 *
 * The AI engine + enablement check are injectable so every branch is testable
 * without network.
 */

export interface AnalyzeOutcome {
  readonly engine: Engine;
  readonly analysis: Analysis;
  readonly crisis: CrisisResult;
  readonly securityCompromiseDetected: boolean;
}

export interface AnalyzeDeps {
  analyzeAI?: (input: AnalyzeRequest) => Promise<Analysis>;
  aiEnabled?: () => boolean;
}

function buildCrisisAnalysis(): Analysis {
  return {
    stressCategory: 'other',
    riskLevel: 'urgent',
    confidence: 0.99,
    sentiment: 'negative',
    summary: 'Crisis signals detected — immediate support resources have been surfaced.',
    stressTriggers: [],
    copingStrategies: [
      'Reach out to someone you trust right now — you do not have to face this alone.',
      'Call one of the helplines shown; trained people are ready to listen 24×7.',
    ],
    mindfulnessExercise:
      'Slow breathing: breathe in for 4, out for 6, and keep yourself company for the next few minutes.',
    encouragement:
      'You matter, and this pain can ease with support. Please reach out right now.',
    crisisFlag: true,
    stressScore: 100,
    securityCompromiseDetected: false,
  };
}

export async function runAnalysis(
  input: AnalyzeRequest,
  deps: AnalyzeDeps = {},
): Promise<AnalyzeOutcome> {
  const aiEnabled = deps.aiEnabled ?? isAiEnabled;
  const analyzeAI = deps.analyzeAI ?? analyzeWithAI;

  const crisis = detectCrisis(input.journalBody);
  const securityCompromiseDetected = detectInjection(input.journalBody);

  let engine: Engine = 'deterministic';
  let analysis: Analysis;

  if (crisis.isCrisis) {
    // LLM fully bypassed — safety response is locked.
    analysis = buildCrisisAnalysis();
  } else if (aiEnabled()) {
    try {
      analysis = await analyzeAI(input);
      engine = 'ai';
    } catch (error) {
      logger.error('analyze', 'AI engine failed; using deterministic fallback', error);
      analysis = analyzeDeterministic(input);
      engine = 'deterministic';
    }
  } else {
    analysis = analyzeDeterministic(input);
  }

  // Authoritative additive fields (consistent across engines).
  analysis = {
    ...analysis,
    securityCompromiseDetected,
    stressScore: crisis.isCrisis
      ? 100
      : computeStressScore({
          riskLevel: analysis.riskLevel,
          sentiment: analysis.sentiment,
          moodRating: input.moodRating,
          crisisFlag: analysis.crisisFlag,
        }),
  };

  return { engine, analysis, crisis, securityCompromiseDetected };
}
