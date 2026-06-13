import type { Analytics } from '@/lib/domain/schemas';
import {
  CATEGORY_DISPLAY,
  RISK_DISPLAY,
  SENTIMENT_DISPLAY,
} from '@/lib/shared/display';

function Bar({
  label,
  icon,
  count,
  total,
}: {
  label: string;
  icon: string;
  count: number;
  total: number;
}) {
  const pct = total === 0 ? 0 : Math.round((count / total) * 100);
  return (
    <li className="flex items-center gap-2 text-sm">
      <span className="w-40 shrink-0">
        <span aria-hidden="true">{icon}</span> {label}
      </span>
      <span
        className="h-3 flex-1 rounded bg-slate-100"
        role="img"
        aria-label={`${label}: ${count} of ${total} (${pct}%)`}
      >
        <span
          className="block h-3 rounded bg-brand-600"
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="w-10 shrink-0 text-right tabular-nums">{count}</span>
    </li>
  );
}

export function AnalyticsPanel({ analytics }: { analytics: Analytics }) {
  const { totalEntries, byCategory, byRisk, bySentiment, averageMood, topTriggers } =
    analytics;

  return (
    <section
      aria-labelledby="analytics-heading"
      className="rounded-lg border border-slate-200 bg-white p-5"
    >
      <h2 id="analytics-heading" className="text-lg font-semibold">
        Wellness analytics
      </h2>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-md bg-slate-50 p-3">
          <dt className="text-xs text-slate-600">Total entries</dt>
          <dd className="text-2xl font-bold tabular-nums">{totalEntries}</dd>
        </div>
        <div className="rounded-md bg-slate-50 p-3">
          <dt className="text-xs text-slate-600">Average mood</dt>
          <dd className="text-2xl font-bold tabular-nums">
            {averageMood.toFixed(2)}
            <span className="text-sm font-normal text-slate-500"> / 5</span>
          </dd>
        </div>
      </dl>

      <h3 className="mt-4 text-sm font-semibold text-slate-700">By stress category</h3>
      <ul className="mt-2 space-y-1">
        {Object.entries(byCategory)
          .filter(([, count]) => count > 0)
          .map(([key, count]) => {
            const meta = CATEGORY_DISPLAY[key as keyof typeof CATEGORY_DISPLAY];
            return (
              <Bar
                key={key}
                label={meta.label}
                icon={meta.icon}
                count={count}
                total={totalEntries}
              />
            );
          })}
      </ul>

      <h3 className="mt-4 text-sm font-semibold text-slate-700">By risk level</h3>
      <ul className="mt-2 space-y-1">
        {Object.entries(byRisk).map(([key, count]) => {
          const meta = RISK_DISPLAY[key as keyof typeof RISK_DISPLAY];
          return (
            <Bar
              key={key}
              label={meta.label}
              icon={meta.icon}
              count={count}
              total={totalEntries}
            />
          );
        })}
      </ul>

      <h3 className="mt-4 text-sm font-semibold text-slate-700">By sentiment</h3>
      <ul className="mt-2 space-y-1">
        {Object.entries(bySentiment).map(([key, count]) => {
          const meta = SENTIMENT_DISPLAY[key as keyof typeof SENTIMENT_DISPLAY];
          return (
            <Bar
              key={key}
              label={meta.label}
              icon={meta.icon}
              count={count}
              total={totalEntries}
            />
          );
        })}
      </ul>

      {topTriggers.length > 0 && (
        <>
          <h3 className="mt-4 text-sm font-semibold text-slate-700">
            Top stress triggers
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {topTriggers.map((t) => (
              <li
                key={t.trigger}
                className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-800"
              >
                {t.trigger} · {t.count}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
