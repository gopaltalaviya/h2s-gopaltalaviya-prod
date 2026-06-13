'use client';

import { useId, useState } from 'react';
import type { Entry } from '@/lib/domain/schemas';
import {
  CATEGORY_DISPLAY,
  RISK_DISPLAY,
  SENTIMENT_DISPLAY,
} from '@/lib/shared/display';
import { Badge } from './Badge';
import { CopyButton } from './CopyButton';
import { FeedbackControl } from './FeedbackControl';
import { CrisisBanner } from './CrisisBanner';
import { HELPLINES } from '@/lib/domain/crisis';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function EntryRow({
  entry,
  onReanalyze,
  reanalyzing,
  columnCount,
}: {
  entry: Entry;
  onReanalyze: (id: string) => void;
  reanalyzing: boolean;
  columnCount: number;
}) {
  const [open, setOpen] = useState(false);
  const detailId = useId();
  const { analysis } = entry;

  const replyText = [
    `Summary: ${analysis.summary}`,
    '',
    'Coping strategies:',
    ...analysis.copingStrategies.map((s) => `- ${s}`),
    '',
    `Mindfulness: ${analysis.mindfulnessExercise}`,
    '',
    analysis.encouragement,
  ].join('\n');

  return (
    <>
      <tr className="border-t border-slate-200">
        <td className="px-3 py-2 text-sm text-slate-700">
          {formatDate(entry.createdAt)}
        </td>
        <td className="px-3 py-2">
          <Badge meta={CATEGORY_DISPLAY[analysis.stressCategory]} />
        </td>
        <td className="px-3 py-2">
          <Badge meta={RISK_DISPLAY[analysis.riskLevel]} />
        </td>
        <td className="px-3 py-2">
          <Badge meta={SENTIMENT_DISPLAY[analysis.sentiment]} />
        </td>
        <td className="px-3 py-2 text-sm tabular-nums">{entry.moodRating}/5</td>
        <td className="px-3 py-2 text-xs uppercase text-slate-500">
          {entry.engine}
        </td>
        <td className="px-3 py-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={detailId}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50"
            >
              {open ? 'Hide' : 'Details'}
            </button>
            <button
              type="button"
              onClick={() => onReanalyze(entry.id)}
              disabled={reanalyzing}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50 disabled:opacity-60"
            >
              {reanalyzing ? 'Re-analysing…' : 'Re-analyse'}
            </button>
          </div>
        </td>
      </tr>
      {open && (
        <tr id={detailId}>
          <td colSpan={columnCount} className="bg-slate-50 px-3 py-3">
            <div className="space-y-3">
              {analysis.crisisFlag && <CrisisBanner helplines={HELPLINES} />}
              <div>
                <h4 className="text-sm font-semibold">Summary</h4>
                <p className="text-sm text-slate-700">{analysis.summary}</p>
                <p className="mt-1 flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5">
                    Stress score: {analysis.stressScore}/100
                  </span>
                  {entry.daysToExam !== null && entry.daysToExam >= 0 && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5">
                      Exam in {entry.daysToExam} day
                      {entry.daysToExam === 1 ? '' : 's'}
                    </span>
                  )}
                  {analysis.securityCompromiseDetected && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">
                      🛡️ Injection attempt handled safely
                    </span>
                  )}
                </p>
              </div>
              {analysis.stressTriggers.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold">Detected triggers</h4>
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {analysis.stressTriggers.map((t) => (
                      <li
                        key={t}
                        className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-slate-200"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <h4 className="text-sm font-semibold">Suggested support</h4>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {analysis.copingStrategies.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-slate-700">
                  <span className="font-medium">Mindfulness:</span>{' '}
                  {analysis.mindfulnessExercise}
                </p>
                <p className="mt-2 text-sm italic text-slate-700">
                  {analysis.encouragement}
                </p>
                <div className="mt-2">
                  <CopyButton text={replyText} label="Copy support text" />
                </div>
              </div>
              <div className="border-t border-slate-200 pt-2">
                <FeedbackControl entryId={entry.id} />
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
