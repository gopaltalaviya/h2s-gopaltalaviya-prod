'use client';

import { useId } from 'react';
import {
  RISK_LEVELS,
  SENTIMENTS,
  SORT_OPTIONS,
  STRESS_CATEGORIES,
  type EntriesQuery,
  type Entry,
} from '@/lib/domain/schemas';
import {
  CATEGORY_DISPLAY,
  RISK_DISPLAY,
  SENTIMENT_DISPLAY,
} from '@/lib/shared/display';
import { EntryRow } from './EntryRow';

const COLUMN_COUNT = 7;

export function EntryTable({
  entries,
  query,
  total,
  totalPages,
  onQueryChange,
  onReanalyze,
  reanalyzingId,
}: {
  entries: Entry[];
  query: EntriesQuery;
  total: number;
  totalPages: number;
  onQueryChange: (patch: Partial<EntriesQuery>) => void;
  onReanalyze: (id: string) => void;
  reanalyzingId: string | null;
}) {
  const ids = {
    search: useId(),
    category: useId(),
    risk: useId(),
    sentiment: useId(),
    sort: useId(),
  };

  const dateSort =
    query.sort === 'newest' ? 'descending' : ('none' as const);
  const riskSort = query.sort === 'risk' ? 'ascending' : ('none' as const);

  return (
    <section aria-labelledby="entries-heading" className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 id="entries-heading" className="text-lg font-semibold">
        Journal history
      </h2>

      {/* Filters */}
      <div
        role="group"
        aria-label="Filter and sort journal entries"
        className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <label htmlFor={ids.search} className="block text-xs font-medium">
            Search
          </label>
          <input
            id={ids.search}
            type="search"
            value={query.search ?? ''}
            onChange={(e) =>
              onQueryChange({ search: e.target.value || undefined, page: 1 })
            }
            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
            placeholder="Search text…"
          />
        </div>
        <div>
          <label htmlFor={ids.category} className="block text-xs font-medium">
            Category
          </label>
          <select
            id={ids.category}
            value={query.category ?? ''}
            onChange={(e) =>
              onQueryChange({
                category: (e.target.value || undefined) as EntriesQuery['category'],
                page: 1,
              })
            }
            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
          >
            <option value="">All</option>
            {STRESS_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_DISPLAY[c].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={ids.risk} className="block text-xs font-medium">
            Risk
          </label>
          <select
            id={ids.risk}
            value={query.riskLevel ?? ''}
            onChange={(e) =>
              onQueryChange({
                riskLevel: (e.target.value || undefined) as EntriesQuery['riskLevel'],
                page: 1,
              })
            }
            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
          >
            <option value="">All</option>
            {RISK_LEVELS.map((r) => (
              <option key={r} value={r}>
                {RISK_DISPLAY[r].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={ids.sentiment} className="block text-xs font-medium">
            Sentiment
          </label>
          <select
            id={ids.sentiment}
            value={query.sentiment ?? ''}
            onChange={(e) =>
              onQueryChange({
                sentiment: (e.target.value || undefined) as EntriesQuery['sentiment'],
                page: 1,
              })
            }
            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
          >
            <option value="">All</option>
            {SENTIMENTS.map((s) => (
              <option key={s} value={s}>
                {SENTIMENT_DISPLAY[s].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={ids.sort} className="block text-xs font-medium">
            Sort by
          </label>
          <select
            id={ids.sort}
            value={query.sort}
            onChange={(e) =>
              onQueryChange({ sort: e.target.value as EntriesQuery['sort'], page: 1 })
            }
            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'newest' ? 'Newest first' : 'Highest risk'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        Sorted by {query.sort === 'newest' ? 'newest first' : 'highest risk'}.
        Showing {entries.length} of {total} entries.
      </p>

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Journal entries with AI wellness analysis
          </caption>
          <thead>
            <tr className="text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" aria-sort={dateSort} className="px-3 py-2">
                Date
              </th>
              <th scope="col" className="px-3 py-2">
                Category
              </th>
              <th scope="col" aria-sort={riskSort} className="px-3 py-2">
                Risk
              </th>
              <th scope="col" className="px-3 py-2">
                Sentiment
              </th>
              <th scope="col" className="px-3 py-2">
                Mood
              </th>
              <th scope="col" className="px-3 py-2">
                Engine
              </th>
              <th scope="col" className="px-3 py-2">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={COLUMN_COUNT} className="px-3 py-6 text-center text-sm text-slate-500">
                  No entries match your filters yet.
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  onReanalyze={onReanalyze}
                  reanalyzing={reanalyzingId === entry.id}
                  columnCount={COLUMN_COUNT}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <nav
        aria-label="Pagination"
        className="mt-4 flex items-center justify-between text-sm"
      >
        <button
          type="button"
          onClick={() => onQueryChange({ page: Math.max(1, query.page - 1) })}
          disabled={query.page <= 1}
          className="rounded-md border border-slate-300 bg-white px-3 py-1 font-medium disabled:opacity-50"
        >
          Previous
        </button>
        <span aria-live="polite">
          Page {query.page} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() =>
            onQueryChange({ page: Math.min(totalPages, query.page + 1) })
          }
          disabled={query.page >= totalPages}
          className="rounded-md border border-slate-300 bg-white px-3 py-1 font-medium disabled:opacity-50"
        >
          Next
        </button>
      </nav>
    </section>
  );
}
