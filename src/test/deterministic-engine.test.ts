import { describe, expect, it } from 'vitest';
import { analyzeDeterministic } from '@/lib/domain/deterministic-engine';
import { AnalysisSchema, type AnalyzeRequest } from '@/lib/domain/schemas';

const base: AnalyzeRequest = {
  journalBody: 'placeholder',
  moodRating: 3,
};

describe('analyzeDeterministic', () => {
  it('is stable: same input → same output', () => {
    const input: AnalyzeRequest = {
      ...base,
      journalBody: 'Tomorrow is my exam and I panic and go blank, so nervous.',
      moodRating: 2,
    };
    expect(analyzeDeterministic(input)).toEqual(analyzeDeterministic(input));
  });

  it('always returns schema-valid output', () => {
    const result = analyzeDeterministic({
      ...base,
      journalBody: 'random text with no keywords at all here',
    });
    expect(AnalysisSchema.safeParse(result).success).toBe(true);
  });

  it('classifies exam anxiety', () => {
    const result = analyzeDeterministic({
      ...base,
      journalBody: 'My exam paper makes me panic, I go blank and feel nervous.',
      moodRating: 2,
    });
    expect(result.stressCategory).toBe('exam-anxiety');
  });

  it('classifies burnout', () => {
    const result = analyzeDeterministic({
      ...base,
      journalBody:
        'I am exhausted and drained, no energy, cant focus, everything is monotonous.',
      moodRating: 2,
    });
    expect(result.stressCategory).toBe('burnout');
  });

  it('escalates risk for low mood + heavy distress', () => {
    const result = analyzeDeterministic({
      ...base,
      journalBody:
        'I am so stressed, anxious, scared and overwhelmed. I cant do this, hopeless.',
      moodRating: 1,
    });
    expect(['high', 'urgent']).toContain(result.riskLevel);
    expect(result.sentiment).toBe('negative');
  });

  it('detects positive sentiment for an upbeat entry', () => {
    const result = analyzeDeterministic({
      ...base,
      journalBody:
        'I feel confident, calm and motivated. Made good progress and feel proud.',
      moodRating: 5,
    });
    expect(result.sentiment).toBe('positive');
    expect(result.riskLevel).toBe('low');
  });

  it('never sets crisisFlag itself (handled by the safety layer)', () => {
    const result = analyzeDeterministic({
      ...base,
      journalBody: 'I dont want to live anymore.',
      moodRating: 1,
    });
    expect(result.crisisFlag).toBe(false);
  });
});
