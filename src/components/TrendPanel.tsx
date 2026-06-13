import type { Analytics } from '@/lib/domain/schemas';

/** Accessible mood-over-time view (temporal patterns). No colour-only meaning. */
export function TrendPanel({ analytics }: { analytics: Analytics }) {
  const { moodTrend, currentStreakDays, averageMood } = analytics;

  return (
    <section
      aria-labelledby="trend-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 id="trend-heading" className="text-lg font-semibold">
        Mood over time
      </h2>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <dt className="text-xs text-slate-600">Journalling streak</dt>
          <dd className="text-2xl font-bold tabular-nums">
            {currentStreakDays}
            <span className="text-sm font-normal text-slate-500">
              {' '}
              day{currentStreakDays === 1 ? '' : 's'}
            </span>
          </dd>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <dt className="text-xs text-slate-600">Average mood</dt>
          <dd className="text-2xl font-bold tabular-nums">
            {averageMood.toFixed(2)}
            <span className="text-sm font-normal text-slate-500"> / 5</span>
          </dd>
        </div>
      </dl>

      {moodTrend.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No entries yet — your mood trend will appear here as you journal.
        </p>
      ) : (
        <>
          {/* Visual sparkline (decorative); the table below is the accessible source. */}
          <div
            aria-hidden="true"
            className="mt-4 flex h-28 items-end gap-1"
          >
            {moodTrend.map((p) => (
              <div
                key={p.date}
                className="flex-1 rounded-t bg-brand-600"
                style={{ height: `${(p.averageMood / 5) * 100}%` }}
                title={`${p.date}: ${p.averageMood}/5`}
              />
            ))}
          </div>

          <table className="mt-4 w-full text-left text-sm">
            <caption className="sr-only">Average mood by day</caption>
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="py-1">
                  Date
                </th>
                <th scope="col" className="py-1">
                  Avg mood
                </th>
                <th scope="col" className="py-1">
                  Entries
                </th>
              </tr>
            </thead>
            <tbody>
              {moodTrend.map((p) => (
                <tr key={p.date} className="border-t border-slate-100">
                  <td className="py-1 tabular-nums">{p.date}</td>
                  <td className="py-1 tabular-nums">{p.averageMood.toFixed(2)} / 5</td>
                  <td className="py-1 tabular-nums">{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
