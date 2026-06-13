/**
 * Exam-timeline routing: convert an exam date into days-remaining and surface
 * stage-appropriate guidance (anxiety tapering as the date nears).
 */

/** Whole days from `now` (date-only, UTC) until the exam date. Negative if past. */
export function daysUntilExam(examDate: string, now: Date = new Date()): number {
  const target = Date.parse(`${examDate}T00:00:00.000Z`);
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(target)) return Number.NaN;
  return Math.round((target - today) / 86_400_000);
}

/** One stage-appropriate coping line, or null if not applicable. */
export function examTimelineAdvice(days: number): string | null {
  if (Number.isNaN(days) || days < 0) return null;
  if (days <= 3) {
    return `Your exam is in ${days} day${days === 1 ? '' : 's'} — protect sleep, do light revision of strong topics, and avoid cramming new material.`;
  }
  if (days <= 14) {
    return `About ${days} days to go — keep a steady daily rhythm with short focused blocks and real recovery breaks.`;
  }
  if (days >= 60) {
    return `You have ${days} days of runway — pace yourself and build sustainable habits; you do not need to peak yet.`;
  }
  return null;
}
