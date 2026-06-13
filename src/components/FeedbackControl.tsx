'use client';

import { useId, useState } from 'react';
import { apiClient } from '@/lib/client/api';

/**
 * Reviews / Feedback pipeline (UI). A student rates how helpful the support was.
 */
export function FeedbackControl({ entryId }: { entryId: string }) {
  const ids = { rating: useId(), helpful: useId(), status: useId() };
  const [rating, setRating] = useState(4);
  const [helpful, setHelpful] = useState(true);
  const [status, setStatus] = useState('');
  const [done, setDone] = useState(false);

  async function submit() {
    setStatus('Sending feedback…');
    const res = await apiClient.sendFeedback({ entryId, helpful, rating });
    if (res.ok) {
      setDone(true);
      setStatus('Thank you — your feedback was recorded.');
    } else {
      setStatus(res.error.message);
    }
  }

  if (done) {
    return (
      <p role="status" aria-live="polite" className="text-xs text-emerald-700">
        Thank you — your feedback was recorded.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex items-center gap-2">
        <input
          id={ids.helpful}
          type="checkbox"
          checked={helpful}
          onChange={(e) => setHelpful(e.target.checked)}
          className="h-4 w-4"
        />
        <label htmlFor={ids.helpful} className="text-xs font-medium">
          This support was helpful
        </label>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={ids.rating} className="text-xs font-medium">
          Rating
        </label>
        <select
          id={ids.rating}
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="rounded-md border border-slate-300 px-2 py-1 text-xs"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={submit}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50"
      >
        Submit feedback
      </button>
      <span id={ids.status} role="status" aria-live="polite" className="text-xs text-slate-600">
        {status}
      </span>
    </div>
  );
}
