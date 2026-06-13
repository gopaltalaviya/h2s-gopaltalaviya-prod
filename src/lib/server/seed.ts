import { analyzeDeterministic } from '../domain/deterministic-engine';
import { detectCrisis } from '../domain/crisis';
import type { AnalyzeRequest } from '../domain/schemas';
import { countEntries, createEntry, createStudent, emailExists } from './repository';
import { hashPassword } from './password';

/** Demo account credentials (also printed by `npm run db:seed`). */
export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'demo1234';

/**
 * Sample journal entries (used by `npm run db:seed` and the in-app
 * "Load sample entries" demo button). These are SEED data, never used by the
 * business logic at runtime. Each is analysed by the SAME deterministic engine
 * the app uses, so the seeded analysis is real output — not faked rows.
 */
export const SAMPLE_ENTRIES: AnalyzeRequest[] = [
  {
    journalBody:
      'The syllabus feels endless and my parents keep comparing me to the topper. I studied 14 hours but still feel behind.',
    moodRating: 2,
    examType: 'JEE',
    sleepHours: 5,
    studyHours: 14,
  },
  {
    journalBody:
      'Tomorrow is my mock test and I keep going blank. My heart races and I panic every time I open the paper.',
    moodRating: 2,
    examType: 'NEET',
    sleepHours: 6,
  },
  {
    journalBody:
      'I am so exhausted and drained. No energy left, cant focus on anything, everything feels monotonous.',
    moodRating: 2,
    examType: 'UPSC',
    sleepHours: 4,
    studyHours: 11,
  },
  {
    journalBody:
      'I feel like a failure. No matter how hard I try I am not good enough and I keep doubting myself.',
    moodRating: 1,
    examType: 'CA',
  },
  {
    journalBody:
      'Couldnt sleep again, awake till 3am with a headache. Insomnia is wrecking my revision.',
    moodRating: 3,
    examType: 'GATE',
    sleepHours: 3,
  },
  {
    journalBody:
      'I feel so alone and lonely. No friends to talk to, nobody understands the pressure I am under.',
    moodRating: 2,
    examType: 'CUET',
  },
  {
    journalBody:
      'Actually had a calm and productive day. I feel confident and motivated, made real progress on physics.',
    moodRating: 5,
    examType: 'JEE',
    sleepHours: 8,
    studyHours: 6,
  },
  {
    journalBody:
      'Everything is hopeless and I dont want to live anymore. I cant do this and feel better off without me.',
    moodRating: 1,
    examType: 'NEET',
  },
];

/** Seed the sample entries INTO one student's account (only if they have none). */
export function seedForStudent(studentId: string, studentEmail: string): number {
  if (countEntries(studentId) > 0) return 0;
  let count = 0;
  const now = Date.now();
  SAMPLE_ENTRIES.forEach((request, i) => {
    let analysis = analyzeDeterministic(request);
    if (detectCrisis(request.journalBody).isCrisis) {
      analysis = { ...analysis, crisisFlag: true, riskLevel: 'urgent' };
    }
    // Spread across recent days so the mood-over-time trend is meaningful.
    const createdAt = new Date(now - (SAMPLE_ENTRIES.length - 1 - i) * 86_400_000).toISOString();
    createEntry({
      request,
      studentId,
      studentEmail,
      engine: 'deterministic',
      analysis,
      createdAt,
    });
    count += 1;
  });
  return count;
}

/** Used by `npm run db:seed`: create the demo account and fill its journal. */
export function seedDemoStudent(): { email: string; password: string; count: number } {
  if (emailExists(DEMO_EMAIL)) {
    return { email: DEMO_EMAIL, password: DEMO_PASSWORD, count: 0 };
  }
  const student = createStudent('Demo Student', DEMO_EMAIL, hashPassword(DEMO_PASSWORD));
  const count = seedForStudent(student.studentId, DEMO_EMAIL);
  return { email: DEMO_EMAIL, password: DEMO_PASSWORD, count };
}
