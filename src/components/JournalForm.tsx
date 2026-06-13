'use client';

import { useId, useState } from 'react';
import { apiClient, type AnalyzeResponse } from '@/lib/client/api';
import {
  AnalyzeRequestSchema,
  EXAM_TYPES,
  LIMITS,
  type AnalyzeRequest,
  type ApiResponse,
} from '@/lib/domain/schemas';
import { daysUntilExam } from '@/lib/domain/exam';
import { VoiceButton } from './VoiceButton';

type SubmitFn = (body: AnalyzeRequest) => Promise<ApiResponse<AnalyzeResponse>>;

export function JournalForm({
  onResult,
  submit = apiClient.analyze,
}: {
  onResult: (result: AnalyzeResponse) => void;
  submit?: SubmitFn;
}) {
  const ids = {
    body: useId(),
    mood: useId(),
    exam: useId(),
    examDate: useId(),
    sleep: useId(),
    study: useId(),
    status: useId(),
  };

  const [journalBody, setJournalBody] = useState('');
  const [moodRating, setMoodRating] = useState(3);
  const [examType, setExamType] = useState('');
  const [examDate, setExamDate] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [studyHours, setStudyHours] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus('');

    const candidate = {
      journalBody: journalBody.trim(),
      moodRating,
      ...(examType ? { examType } : {}),
      ...(examDate ? { examDate } : {}),
      ...(sleepHours !== '' ? { sleepHours: Number(sleepHours) } : {}),
      ...(studyHours !== '' ? { studyHours: Number(studyHours) } : {}),
    };

    const parsed = AnalyzeRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      setStatus('Please fix the highlighted fields.');
      return;
    }

    setErrors({});
    setLoading(true);
    setStatus('Analysing your entry…');
    try {
      const res = await submit(parsed.data);
      if (res.ok) {
        onResult(res.data);
        setStatus('Analysis complete. Your insights are ready below.');
        setJournalBody('');
        setSleepHours('');
        setStudyHours('');
      } else {
        setStatus(res.error.message);
        setErrors({ form: res.error.message });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="form-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 id="form-heading" className="text-lg font-semibold">
        How are you feeling today?
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Write freely about your day. MindGuard analyses it privately to surface
        stress triggers and tailored support.
      </p>
      <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
        MindGuard offers supportive guidance, not medical advice or diagnosis. In
        a crisis, please contact a helpline immediately.
      </p>

      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={ids.body} className="block text-sm font-medium">
              Daily journal entry <span aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            <VoiceButton
              label="Dictate"
              onText={(t) =>
                setJournalBody((prev) => (prev ? `${prev} ${t}` : t))
              }
            />
          </div>
          <textarea
            id={ids.body}
            value={journalBody}
            onChange={(e) => setJournalBody(e.target.value)}
            required
            rows={5}
            maxLength={LIMITS.journalMax}
            aria-invalid={Boolean(errors.journalBody)}
            aria-describedby={errors.journalBody ? `${ids.body}-err` : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            placeholder="Today the syllabus felt endless and I couldn't sleep…"
          />
          {errors.journalBody && (
            <p id={`${ids.body}-err`} role="alert" className="mt-1 text-sm text-red-700">
              {errors.journalBody}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.mood} className="block text-sm font-medium">
              Mood (1 = low, 5 = great) <span aria-hidden="true">*</span>
            </label>
            <select
              id={ids.mood}
              value={moodRating}
              onChange={(e) => setMoodRating(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={ids.exam} className="block text-sm font-medium">
              Exam (optional)
            </label>
            <select
              id={ids.exam}
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            >
              <option value="">Not specified</option>
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor={ids.examDate} className="block text-sm font-medium">
            Exam date (optional)
          </label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id={ids.examDate}
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="rounded-lg border border-slate-300 p-2 text-sm"
            />
            {examDate && daysUntilExam(examDate) >= 0 && (
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800">
                T-minus {daysUntilExam(examDate)} day
                {daysUntilExam(examDate) === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.sleep} className="block text-sm font-medium">
              Sleep hours (optional)
            </label>
            <input
              id={ids.sleep}
              type="number"
              min={0}
              max={24}
              step={0.5}
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor={ids.study} className="block text-sm font-medium">
              Study hours (optional)
            </label>
            <input
              id={ids.study}
              type="number"
              min={0}
              max={24}
              step={0.5}
              value={studyHours}
              onChange={(e) => setStudyHours(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </div>
        </div>

        {errors.form && (
          <p role="alert" className="text-sm text-red-700">
            {errors.form}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Analysing…' : 'Analyse my entry'}
        </button>

        <p id={ids.status} role="status" aria-live="polite" className="text-sm text-slate-600">
          {status}
        </p>
      </form>
    </section>
  );
}
