/** @fileoverview Analytics repository: scoped aggregation via SQL GROUP BY. */
import { all, get, safeJsonArray } from './shared';
import {
  AnalyticsSchema,
  RISK_LEVELS,
  SENTIMENTS,
  STRESS_CATEGORIES,
  type Analytics,
  type RiskLevel,
  type Sentiment,
  type StressCategory,
} from '../../domain/schemas';

function zeroRecord<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  const today = new Date();
  let streak = 0;
  // Walk backwards from today (UTC) while a journal exists for that day.
  for (let i = 0; i < 366; i += 1) {
    const d = new Date(today.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    if (set.has(key)) streak += 1;
    else if (i === 0) continue; // allow "no entry yet today" without breaking streak
    else break;
  }
  return streak;
}

function countBy<K extends string>(
  studentId: string,
  column: string,
  keys: readonly K[],
): Record<K, number> {
  const out = zeroRecord<K>(keys);
  const rows = all<{ k: string; n: number }>(
    `SELECT ${column} AS k, COUNT(*) AS n FROM entries WHERE student_id = ? GROUP BY ${column}`,
    studentId,
  );
  for (const r of rows) if (r.k in out) out[r.k as K] = r.n;
  return out;
}

export function computeAnalyticsScoped(studentId: string): Analytics {
  const byCategory = countBy<StressCategory>(studentId, 'stress_category', STRESS_CATEGORIES);
  const byRisk = countBy<RiskLevel>(studentId, 'risk_level', RISK_LEVELS);
  const bySentiment = countBy<Sentiment>(studentId, 'sentiment', SENTIMENTS);

  const agg = get<{ total: number; avgMood: number | null }>(
    'SELECT COUNT(*) AS total, AVG(mood_rating) AS avgMood FROM entries WHERE student_id = ?',
    studentId,
  ) ?? { total: 0, avgMood: null };

  const moodTrend = all<{ d: string; avgMood: number; n: number }>(
    `SELECT date(created_at) AS d, AVG(mood_rating) AS avgMood, COUNT(*) AS n
     FROM entries WHERE student_id = ? GROUP BY date(created_at) ORDER BY d ASC`,
    studentId,
  ).map((r) => ({
    date: r.d,
    averageMood: Math.round(r.avgMood * 100) / 100,
    count: r.n,
  }));

  // Triggers: read ONLY the small JSON column (not full rows).
  const triggerCounts = new Map<string, number>();
  for (const r of all<{ t: string }>(
    'SELECT stress_triggers AS t FROM entries WHERE student_id = ?',
    studentId,
  )) {
    const arr = safeJsonArray(r.t);
    if (Array.isArray(arr)) {
      for (const trig of arr) {
        if (typeof trig === 'string') {
          triggerCounts.set(trig, (triggerCounts.get(trig) ?? 0) + 1);
        }
      }
    }
  }
  const topTriggers = [...triggerCounts.entries()]
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count || a.trigger.localeCompare(b.trigger))
    .slice(0, 5);

  const distinctDates = all<{ d: string }>(
    'SELECT DISTINCT date(created_at) AS d FROM entries WHERE student_id = ?',
    studentId,
  ).map((r) => r.d);

  return AnalyticsSchema.parse({
    totalEntries: agg.total,
    byCategory,
    byRisk,
    bySentiment,
    averageMood: agg.avgMood ? Math.round(agg.avgMood * 100) / 100 : 0,
    topTriggers,
    moodTrend,
    currentStreakDays: computeStreak(distinctDates),
  });
}
