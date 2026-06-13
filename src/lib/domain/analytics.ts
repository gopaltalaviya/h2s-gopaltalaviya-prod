import {
  RISK_LEVELS,
  SENTIMENTS,
  STRESS_CATEGORIES,
  type Analytics,
  type Entry,
  type RiskLevel,
  type Sentiment,
  type StressCategory,
} from './schemas';

/**
 * Pure O(n) analytics aggregation over a set of entries. Single linear pass.
 * Used in unit tests and as a fallback; the API path uses SQL GROUP BY
 * aggregation in the repository for scalability (no full-table in-memory scan).
 */

function computeStreak(dates: Set<string>): number {
  if (dates.size === 0) return 0;
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 366; i += 1) {
    const key = new Date(today.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    if (dates.has(key)) streak += 1;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

export function computeAnalytics(entries: readonly Entry[]): Analytics {
  const byCategory = Object.fromEntries(
    STRESS_CATEGORIES.map((c) => [c, 0]),
  ) as Record<StressCategory, number>;
  const byRisk = Object.fromEntries(RISK_LEVELS.map((r) => [r, 0])) as Record<
    RiskLevel,
    number
  >;
  const bySentiment = Object.fromEntries(
    SENTIMENTS.map((s) => [s, 0]),
  ) as Record<Sentiment, number>;

  const triggerCounts = new Map<string, number>();
  const moodByDate = new Map<string, { sum: number; count: number }>();
  const dateSet = new Set<string>();
  let moodSum = 0;

  for (const entry of entries) {
    byCategory[entry.analysis.stressCategory] += 1;
    byRisk[entry.analysis.riskLevel] += 1;
    bySentiment[entry.analysis.sentiment] += 1;
    moodSum += entry.moodRating;
    for (const trigger of entry.analysis.stressTriggers) {
      triggerCounts.set(trigger, (triggerCounts.get(trigger) ?? 0) + 1);
    }
    const date = entry.createdAt.slice(0, 10);
    dateSet.add(date);
    const bucket = moodByDate.get(date) ?? { sum: 0, count: 0 };
    bucket.sum += entry.moodRating;
    bucket.count += 1;
    moodByDate.set(date, bucket);
  }

  const total = entries.length;
  const topTriggers = [...triggerCounts.entries()]
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count || a.trigger.localeCompare(b.trigger))
    .slice(0, 5);

  const moodTrend = [...moodByDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, { sum, count }]) => ({
      date,
      averageMood: Math.round((sum / count) * 100) / 100,
      count,
    }));

  return {
    totalEntries: total,
    byCategory,
    byRisk,
    bySentiment,
    averageMood: total === 0 ? 0 : Math.round((moodSum / total) * 100) / 100,
    topTriggers,
    moodTrend,
    currentStreakDays: computeStreak(dateSet),
  };
}
