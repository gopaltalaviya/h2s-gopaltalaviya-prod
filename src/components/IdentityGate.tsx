'use client';

import { useId, useState } from 'react';
import { apiClient } from '@/lib/client/api';
import { IdentifyRequestSchema, type Identity } from '@/lib/domain/schemas';

type Mode = 'login' | 'signup';

/** Password-protected onboarding: log in or sign up. Sets the signed cookie. */
export function IdentityGate({
  onIdentified,
}: {
  onIdentified: (identity: Identity) => void;
}) {
  const ids = { name: useId(), email: useId(), password: useId(), status: useId() };
  const [mode, setMode] = useState<Mode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setStatus('');
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus('');

    const candidate =
      mode === 'signup'
        ? { mode, displayName: displayName.trim(), email: email.trim(), password }
        : { mode, email: email.trim(), password };

    const parsed = IdentifyRequestSchema.safeParse(candidate);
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
    setStatus(mode === 'signup' ? 'Creating your account…' : 'Signing you in…');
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
        {mode === 'login' ? 'Welcome back to MindGuard' : 'Create your MindGuard account'}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Your private wellness journal. Your data is password-protected and scoped
        only to you.
      </p>

      <div role="group" aria-label="Choose log in or sign up" className="mt-4 flex gap-2">
        <button
          type="button"
          aria-pressed={mode === 'login'}
          onClick={() => switchMode('login')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            mode === 'login' ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Log in
        </button>
        <button
          type="button"
          aria-pressed={mode === 'signup'}
          onClick={() => switchMode('signup')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            mode === 'signup' ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Sign up
        </button>
      </div>

      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
        {mode === 'signup' && (
          <div>
            <label htmlFor={ids.name} className="block text-sm font-medium">
              Your name
            </label>
            <input
              id={ids.name}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="name"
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
        )}

        <div>
          <label htmlFor={ids.email} className="block text-sm font-medium">
            Email
          </label>
          <input
            id={ids.email}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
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

        <div>
          <label htmlFor={ids.password} className="block text-sm font-medium">
            Password
          </label>
          <input
            id={ids.password}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? `${ids.password}-err` : undefined}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
          />
          {errors.password && (
            <p id={`${ids.password}-err`} role="alert" className="mt-1 text-sm text-red-700">
              {errors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
        >
          {loading
            ? 'Please wait…'
            : mode === 'signup'
              ? 'Create account'
              : 'Log in'}
        </button>
        <p id={ids.status} role="status" aria-live="polite" className="text-sm text-red-700">
          {status}
        </p>
      </form>
    </section>
  );
}
