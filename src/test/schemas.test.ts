import { describe, expect, it } from 'vitest';
import {
  AnalysisSchema,
  AnalyzeRequestSchema,
  FeedbackRequestSchema,
} from '@/lib/domain/schemas';

const validRequest = {
  journalBody: 'I am stressed about my exam tomorrow.',
  moodRating: 3,
};

describe('AnalyzeRequestSchema', () => {
  it('accepts a valid request', () => {
    expect(AnalyzeRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it('rejects an invalid email', () => {
    const result = AnalyzeRequestSchema.safeParse({
      ...validRequest,
      studentEmail: 'not-an-email',
    });
    expect(result.success).toBe(false);
  });

  it('rejects an empty journal body', () => {
    const result = AnalyzeRequestSchema.safeParse({
      ...validRequest,
      journalBody: '   ',
    });
    expect(result.success).toBe(false);
  });

  it('rejects an out-of-range mood rating', () => {
    expect(
      AnalyzeRequestSchema.safeParse({ ...validRequest, moodRating: 9 }).success,
    ).toBe(false);
  });

  it('rejects unknown keys (.strict)', () => {
    const result = AnalyzeRequestSchema.safeParse({
      ...validRequest,
      isAdmin: true,
    });
    expect(result.success).toBe(false);
  });
});

describe('AnalysisSchema', () => {
  const validAnalysis = {
    stressCategory: 'exam-anxiety',
    riskLevel: 'high',
    confidence: 0.8,
    sentiment: 'negative',
    summary: 'A short summary.',
    stressTriggers: ['exam'],
    copingStrategies: ['Breathe slowly.'],
    mindfulnessExercise: 'Box breathing.',
    encouragement: 'You can do this.',
    crisisFlag: false,
    stressScore: 70,
    securityCompromiseDetected: false,
  };

  it('accepts a valid analysis', () => {
    expect(AnalysisSchema.safeParse(validAnalysis).success).toBe(true);
  });

  it('rejects an unknown enum value', () => {
    expect(
      AnalysisSchema.safeParse({ ...validAnalysis, riskLevel: 'critical' })
        .success,
    ).toBe(false);
  });

  it('rejects confidence outside [0,1]', () => {
    expect(
      AnalysisSchema.safeParse({ ...validAnalysis, confidence: 1.5 }).success,
    ).toBe(false);
  });

  it('requires at least one coping strategy', () => {
    expect(
      AnalysisSchema.safeParse({ ...validAnalysis, copingStrategies: [] })
        .success,
    ).toBe(false);
  });
});

describe('FeedbackRequestSchema', () => {
  it('accepts valid feedback', () => {
    expect(
      FeedbackRequestSchema.safeParse({
        entryId: '11111111-1111-1111-1111-111111111111',
        helpful: true,
        rating: 5,
      }).success,
    ).toBe(true);
  });

  it('rejects a non-uuid entryId', () => {
    expect(
      FeedbackRequestSchema.safeParse({
        entryId: 'abc',
        helpful: true,
        rating: 5,
      }).success,
    ).toBe(false);
  });
});
