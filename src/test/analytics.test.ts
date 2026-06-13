import { describe, expect, it } from 'vitest';
import { computeAnalytics } from '@/lib/domain/analytics';
import type { Analysis, Entry } from '@/lib/domain/schemas';

function entry(partial: Partial<Analysis> & { mood: number }): Entry {
  const analysis: Analysis = {
    stressCategory: partial.stressCategory ?? 'other',
    riskLevel: partial.riskLevel ?? 'low',
    confidence: 0.5,
    sentiment: partial.sentiment ?? 'neutral',
    summary: 'x',
    stressTriggers: partial.stressTriggers ?? [],
    copingStrategies: ['x'],
    mindfulnessExercise: 'x',
    encouragement: 'x',
    crisisFlag: false,
    stressScore: 50,
    securityCompromiseDetected: false,
  };
  return {
    id: '11111111-1111-1111-1111-111111111111',
    createdAt: '2026-01-01T00:00:00.000Z',
    studentId: '99999999-9999-9999-9999-999999999999',
    studentEmail: 'a@b.com',
    journalBody: 'x',
    moodRating: partial.mood,
    examType: null,
    examDate: null,
    daysToExam: null,
    sleepHours: null,
    studyHours: null,
    engine: 'deterministic',
    analysis,
  };
}

describe('computeAnalytics', () => {
  it('returns zeros for an empty set', () => {
    const a = computeAnalytics([]);
    expect(a.totalEntries).toBe(0);
    expect(a.averageMood).toBe(0);
    expect(a.topTriggers).toEqual([]);
  });

  it('aggregates counts, average mood and top triggers', () => {
    const entries: Entry[] = [
      entry({ mood: 2, stressCategory: 'burnout', riskLevel: 'high', sentiment: 'negative', stressTriggers: ['tired', 'exam'] }),
      entry({ mood: 4, stressCategory: 'burnout', riskLevel: 'low', sentiment: 'positive', stressTriggers: ['tired'] }),
      entry({ mood: 3, stressCategory: 'exam-anxiety', riskLevel: 'medium', sentiment: 'neutral', stressTriggers: ['exam'] }),
    ];
    const a = computeAnalytics(entries);

    expect(a.totalEntries).toBe(3);
    expect(a.byCategory.burnout).toBe(2);
    expect(a.byCategory['exam-anxiety']).toBe(1);
    expect(a.byRisk.high).toBe(1);
    expect(a.bySentiment.negative).toBe(1);
    expect(a.averageMood).toBe(3);
    // Both 'exam' and 'tired' occur twice; ties break alphabetically.
    expect(a.topTriggers).toContainEqual({ trigger: 'tired', count: 2 });
    expect(a.topTriggers).toContainEqual({ trigger: 'exam', count: 2 });
    expect(a.topTriggers[0]).toEqual({ trigger: 'exam', count: 2 });
  });
});
