'use client';

import { useId, useState } from 'react';
import { apiClient } from '@/lib/client/api';
import { IdentifyRequestSchema, type Identity } from '@/lib/domain/schemas';

/** Friendly, password-free onboarding. Sets the signed identity cookie. */
export function IdentityGate({
  onIdentified,
}: {
  onIdentified: (identity: Identity) => void;
}) {
  const ids = { name: useId(), email: useId(), status: useId() };
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = IdentifyRequestSchema.safeParse({
      displayName: displayName.trim(),
      email: email.trim(),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setLoading(true);
    setStatus('Setting things up…');
    const res = await apiClient.identify(parsed.data);
    setLoading(false);
    if (res.ok) {
      onIdentified(res.data.identity);
    } else {
      setStatus(res.error.message);
    }
  }

  return (
    <section
      aria-labelledby="welcome-heading"
      className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="welcome-heading" className="text-xl font-semibold">
        Welcome to MindGuard 👋
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Your private wellness journal. Tell us what to call you — your entries
        stay scoped to you. No password needed.
      </p>

      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor={ids.name} className="block text-sm font-medium">
            Your name
          </label>
          <input
            id={ids.name}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            aria-invalid={Boolean(errors.displayName)}
            aria-describedby={errors.displayName ? `${ids.name}-err` : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            placeholder="e.g. Aarav"
          />
          {errors.displayName && (
            <p id={`${ids.name}-err`} role="alert" className="mt-1 text-sm text-red-700">
              {errors.displayName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={ids.email} className="block text-sm font-medium">
            Email
          </label>
          <input
            id={ids.email}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${ids.email}-err` : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            placeholder="you@example.com"
          />
          {errors.email && (
            <p id={`${ids.email}-err`} role="alert" className="mt-1 text-sm text-red-700">
              {errors.email}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
        >
          {loading ? 'Starting…' : 'Start journaling'}
        </button>
        <p id={ids.status} role="status" aria-live="polite" className="text-sm text-slate-600">
          {status}
        </p>
      </form>
    </section>
  );
}
