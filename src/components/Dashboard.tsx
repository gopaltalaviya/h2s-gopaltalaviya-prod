'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  apiClient,
  type AnalyzeResponse,
  type EntriesResponse,
} from '@/lib/client/api';
import type { EntriesQuery, Identity, Notification } from '@/lib/domain/schemas';
import type { CrisisResult } from '@/lib/domain/crisis';
import { IdentityGate } from './IdentityGate';
import { JournalForm } from './JournalForm';
import { EntryTable } from './EntryTable';
import { AnalyticsPanel } from './AnalyticsPanel';
import { TrendPanel } from './TrendPanel';
import { CompanionChat } from './CompanionChat';
import { NotificationsPanel } from './NotificationsPanel';
import { CrisisBanner } from './CrisisBanner';

const DEFAULT_QUERY: EntriesQuery = { page: 1, pageSize: 10, sort: 'newest' };

function toParams(query: EntriesQuery): Record<string, string> {
  const params: Record<string, string> = {
    page: String(query.page),
    pageSize: String(query.pageSize),
    sort: query.sort,
  };
  if (query.category) params.category = query.category;
  if (query.riskLevel) params.riskLevel = query.riskLevel;
  if (query.sentiment) params.sentiment = query.sentiment;
  if (query.search) params.search = query.search;
  return params;
}

export function Dashboard() {
  const [identity, setIdentity] = useState<Identity | null | undefined>(undefined);
  const [query, setQuery] = useState<EntriesQuery>(DEFAULT_QUERY);
  const [data, setData] = useState<EntriesResponse | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [latestCrisis, setLatestCrisis] = useState<CrisisResult | null>(null);
  const [reanalyzingId, setReanalyzingId] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [downtrend, setDowntrend] = useState(false);

  const loadEntries = useCallback(async (q: EntriesQuery) => {
    const res = await apiClient.fetchEntries(toParams(q));
    if (res.ok) setData(res.data);
  }, []);

  const loadNotifications = useCallback(async () => {
    const res = await apiClient.fetchNotifications();
    if (res.ok) setNotifications(res.data.notifications);
  }, []);

  // Resolve identity once on mount.
  useEffect(() => {
    void apiClient.me().then((res) => {
      setIdentity(res.ok ? res.data.identity : null);
    });
  }, []);

  // Load data whenever identity or query changes.
  useEffect(() => {
    if (!identity) return;
    void loadEntries(query);
  }, [identity, query, loadEntries]);

  useEffect(() => {
    if (!identity) return;
    void loadNotifications();
  }, [identity, loadNotifications]);

  const handleQueryChange = useCallback((patch: Partial<EntriesQuery>) => {
    setQuery((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResult = useCallback(
    async (result: AnalyzeResponse) => {
      setLatestCrisis(result.crisis);
      setDowntrend(result.downtrend);
      setLiveMessage(
        `New entry analysed: ${result.entry.analysis.stressCategory}, ${result.entry.analysis.riskLevel} risk.`,
      );
      const reset = { ...DEFAULT_QUERY };
      setQuery(reset);
      await Promise.all([loadEntries(reset), loadNotifications()]);
    },
    [loadEntries, loadNotifications],
  );

  const handleReanalyze = useCallback(
    async (id: string) => {
      setReanalyzingId(id);
      const res = await apiClient.reanalyze(id);
      if (res.ok) {
        setLatestCrisis(res.data.crisis);
        setLiveMessage('Entry re-analysed.');
        await Promise.all([loadEntries(query), loadNotifications()]);
      }
      setReanalyzingId(null);
    },
    [query, loadEntries, loadNotifications],
  );

  const handleForget = useCallback(async () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Permanently delete all your journals, chats and data?')
    ) {
      return;
    }
    const res = await apiClient.forget();
    if (res.ok) {
      setData(null);
      setNotifications([]);
      setIdentity(null);
    }
  }, []);

  const handleLoadDemo = useCallback(async () => {
    setLoadingDemo(true);
    const res = await apiClient.loadDemo();
    if (res.ok) {
      setLiveMessage(`Loaded ${res.data.count} sample entries.`);
      await Promise.all([loadEntries(DEFAULT_QUERY), loadNotifications()]);
      setQuery(DEFAULT_QUERY);
    }
    setLoadingDemo(false);
  }, [loadEntries, loadNotifications]);

  if (identity === undefined) {
    return (
      <p role="status" aria-live="polite" className="text-sm text-slate-600">
        Loading…
      </p>
    );
  }

  if (identity === null) {
    return <IdentityGate onIdentified={setIdentity} />;
  }

  const isEmpty = data !== null && data.total === 0;

  return (
    <div className="space-y-6">
      <p aria-live="polite" className="sr-only">
        {liveMessage}
      </p>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Hi <span className="font-semibold">{identity.displayName}</span> — this
          is your private space.
        </p>
        {isEmpty && (
          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={loadingDemo}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
          >
            {loadingDemo ? 'Loading…' : 'Load sample entries'}
          </button>
        )}
      </div>

      {latestCrisis?.isCrisis && <CrisisBanner helplines={latestCrisis.helplines} />}

      {downtrend && (
        <section
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
          aria-label="Wellbeing nudge"
        >
          <strong>📉 A gentle check-in:</strong> your mood has dipped a few days
          in a row. That is worth pausing for — consider a real break, some rest,
          or talking it through with the companion or someone you trust.
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <JournalForm onResult={handleResult} />
        <CompanionChat />
      </div>

      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <TrendPanel analytics={data.analytics} />
          <AnalyticsPanel analytics={data.analytics} />
        </div>
      )}

      <NotificationsPanel notifications={notifications} />

      {data && (
        <EntryTable
          entries={data.entries}
          query={query}
          total={data.total}
          totalPages={data.totalPages}
          onQueryChange={handleQueryChange}
          onReanalyze={handleReanalyze}
          reanalyzingId={reanalyzingId}
        />
      )}

      <section
        aria-labelledby="data-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 id="data-heading" className="text-lg font-semibold">
          Your data
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          You are in control. Export everything we hold about you, or erase it
          permanently at any time.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a
            href="/api/export"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            Export my data (JSON)
          </a>
          <button
            type="button"
            onClick={handleForget}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-50"
          >
            Delete all my data
          </button>
        </div>
      </section>
    </div>
  );
}
