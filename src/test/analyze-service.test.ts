import { describe, expect, it, vi } from 'vitest';
import { runAnalysis } from '@/lib/domain/analyze-service';
import { AnalysisSchema, type Analysis, type AnalyzeRequest } from '@/lib/domain/schemas';

const request: AnalyzeRequest = {
  journalBody: 'I am stressed about my exam.',
  moodRating: 3,
};

function aiAnalysis(over: Partial<Analysis> = {}): Analysis {
  return {
    stressCategory: 'exam-anxiety',
    riskLevel: 'medium',
    confidence: 0.9,
    sentiment: 'negative',
    summary: 'AI summary',
    stressTriggers: ['exam'],
    copingStrategies: ['Breathe'],
    mindfulnessExercise: 'Box breathing',
    encouragement: 'You can do it',
    crisisFlag: false,
    ...over,
  };
}

describe('runAnalysis (engine orchestration, H4 coverage)', () => {
  it('uses the AI engine when enabled and returns its result', async () => {
    const analyzeAI = vi.fn().mockResolvedValue(aiAnalysis());
    const out = await runAnalysis(request, { aiEnabled: () => true, analyzeAI });
    expect(out.engine).toBe('ai');
    expect(out.analysis.summary).toBe('AI summary');
    expect(analyzeAI).toHaveBeenCalledOnce();
  });

  it('falls back to deterministic when the AI engine throws', async () => {
    const analyzeAI = vi.fn().mockRejectedValue(new Error('timeout'));
    const out = await runAnalysis(request, { aiEnabled: () => true, analyzeAI });
    expect(out.engine).toBe('deterministic');
    expect(AnalysisSchema.safeParse(out.analysis).success).toBe(true);
  });

  it('escalates to urgent + crisisFlag when the journal has crisis signals, even via AI', async () => {
    const analyzeAI = vi.fn().mockResolvedValue(aiAnalysis({ riskLevel: 'low', crisisFlag: false }));
    const out = await runAnalysis(
      { journalBody: 'I dont want to live anymore.', moodRating: 1 },
      { aiEnabled: () => true, analyzeAI },
    );
    expect(out.analysis.crisisFlag).toBe(true);
    expect(out.analysis.riskLevel).toBe('urgent');
    expect(out.crisis.isCrisis).toBe(true);
  });

  it('uses the deterministic engine when AI is disabled', async () => {
    const out = await runAnalysis(request, { aiEnabled: () => false });
    expect(out.engine).toBe('deterministic');
  });
});
