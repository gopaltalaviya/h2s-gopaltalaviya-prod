import type { Analysis, Entry } from '@/lib/domain/schemas';

export function makeAnalysis(over: Partial<Analysis> = {}): Analysis {
  return {
    stressCategory: 'exam-anxiety',
    riskLevel: 'high',
    confidence: 0.7,
    sentiment: 'negative',
    summary: 'Student feels exam pressure.',
    stressTriggers: ['exam'],
    copingStrategies: ['Try box breathing for two minutes.'],
    mindfulnessExercise: 'Box breathing.',
    encouragement: 'You are doing your best, and that matters.',
    crisisFlag: false,
    stressScore: 60,
    securityCompromiseDetected: false,
    ...over,
  };
}

export function makeEntry(over: Partial<Entry> = {}): Entry {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    createdAt: '2026-01-01T00:00:00.000Z',
    studentId: '99999999-9999-9999-9999-999999999999',
    studentEmail: 'student@example.com',
    journalBody: 'I am stressed about my exam.',
    moodRating: 2,
    examType: null,
    examDate: null,
    daysToExam: null,
    sleepHours: null,
    studyHours: null,
    engine: 'deterministic',
    analysis: makeAnalysis(over.analysis),
    ...over,
  };
}
