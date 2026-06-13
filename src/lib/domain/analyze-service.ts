import { analyzeDeterministic } from './deterministic-engine';
import { analyzeWithAI, isAiEnabled } from './ai-engine';
import { detectCrisis, type CrisisResult } from './crisis';
import { type Analysis, type AnalyzeRequest, type Engine } from './schemas';

/**
 * Orchestrates a single wellness analysis.
 *
 * Strategy:
 *   1. If a Claude key is configured, try the AI engine.
 *   2. On ANY AI failure (timeout, error, invalid/unsafe output) fall back to
 *      the deterministic engine — logged server-side ONLY, never to the client.
 *   3. ALWAYS run the deterministic crisis-safety layer last. It can only ever
 *      *escalate* (floor risk to urgent + set crisisFlag), never downgrade.
 *
 * The AI engine + enablement check are injectable so the AI path (incl. an
 * AI-returned crisisFlag and AI-failure fallback) is testable without network.
 */

export interface AnalyzeOutcome {
  readonly engine: Engine;
  readonly analysis: Analysis;
  readonly crisis: CrisisResult;
}

export interface AnalyzeDeps {
  analyzeAI?: (input: AnalyzeRequest) => Promise<Analysis>;
  aiEnabled?: () => boolean;
}

export async function runAnalysis(
  input: AnalyzeRequest,
  deps: AnalyzeDeps = {},
): Promise<AnalyzeOutcome> {
  const aiEnabled = deps.aiEnabled ?? isAiEnabled;
  const analyzeAI = deps.analyzeAI ?? analyzeWithAI;

  let engine: Engine = 'deterministic';
  let analysis: Analysis;

  if (aiEnabled()) {
    try {
      analysis = await analyzeAI(input);
      engine = 'ai';
    } catch (error) {
      console.error('[analyze] AI engine failed; using deterministic fallback', error);
      analysis = analyzeDeterministic(input);
      engine = 'deterministic';
    }
  } else {
    analysis = analyzeDeterministic(input);
  }

  // Non-bypassable safety escalation.
  const crisis = detectCrisis(input.journalBody);
  if (crisis.isCrisis) {
    analysis = { ...analysis, crisisFlag: true, riskLevel: 'urgent' };
  }

  return { engine, analysis, crisis };
}
