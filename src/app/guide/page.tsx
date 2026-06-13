import type { Metadata } from 'next';
import Link from 'next/link';

/**
 * @fileoverview Standalone intro / how-to-use guide page (route: /guide).
 *
 * Self-contained presentational page — imports nothing from `lib/**`, so it is
 * decoupled from the engine/data layers and safe to render independently. All
 * content here is static, public, informational copy (no business logic).
 */

export const metadata: Metadata = {
  title: 'Guide — How MindGuard works',
  description:
    'A quick guide to using MindGuard: daily journaling, your AI companion, wellness trends, privacy, and crisis safety.',
};

interface Step {
  readonly n: number;
  readonly title: string;
  readonly body: string;
}

const STEPS: readonly Step[] = [
  {
    n: 1,
    title: 'Create your private space',
    body: 'Sign up with your name, email, and a password. This creates a private space scoped only to you — no one else can see your entries.',
  },
  {
    n: 2,
    title: 'Write or speak your day',
    body: 'Journal freely about how studying feels. Short on energy to type? Use the 🎙 Dictate button to speak instead — your voice becomes text.',
  },
  {
    n: 3,
    title: 'Get instant, tailored support',
    body: 'MindGuard analyses your entry privately to surface hidden stress triggers, a 0–100 stress score, coping strategies, and an adaptive mindfulness exercise.',
  },
  {
    n: 4,
    title: 'Talk it through',
    body: 'Open the companion chat any time for a warm, multi-turn conversation that remembers your recent context and gently suggests next steps.',
  },
  {
    n: 5,
    title: 'Watch your patterns',
    body: 'Your dashboard charts mood over time and a journalling streak, so you can spot emotional patterns and burnout trends early.',
  },
];

interface Feature {
  readonly icon: string;
  readonly title: string;
  readonly body: string;
}

const FEATURES: readonly Feature[] = [
  {
    icon: '🧠',
    title: 'Hidden-trigger analysis',
    body: 'Goes beyond keywords to name the stressors a basic tracker would miss.',
  },
  {
    icon: '💬',
    title: 'Always-available companion',
    body: 'A non-clinical, empathetic chat that listens whenever exam stress hits.',
  },
  {
    icon: '📈',
    title: 'Trends & streaks',
    body: 'Mood-over-time, category breakdowns, and a 3-day downturn nudge.',
  },
  {
    icon: '🗓️',
    title: 'Exam-aware advice',
    body: 'Add your exam date and guidance adapts as the day gets closer.',
  },
  {
    icon: '🛡️',
    title: 'Privacy by design',
    body: 'Your data is scoped to you. Export it or erase it entirely, any time.',
  },
  {
    icon: '❤️',
    title: 'Crisis safety',
    body: 'Self-harm signals instantly surface real helplines — never an AI guess.',
  },
];

interface Helpline {
  readonly name: string;
  readonly contact: string;
  readonly detail: string;
}

const HELPLINES: readonly Helpline[] = [
  {
    name: 'Tele-MANAS (Govt. of India)',
    contact: '14416',
    detail: 'Toll-free, 24×7, multilingual mental-health support.',
  },
  {
    name: 'KIRAN Helpline',
    contact: '1800-599-0019',
    detail: '24×7 toll-free helpline (Ministry of Social Justice).',
  },
  {
    name: 'Vandrevala Foundation',
    contact: '1860-2662-345',
    detail: '24×7 mental-health support and counselling.',
  },
  {
    name: 'iCall (TISS)',
    contact: '9152987821',
    detail: 'Psychosocial counselling, Mon–Sat, 10am–8pm.',
  },
];

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="text-xl font-bold text-slate-900">
      {children}
    </h2>
  );
}

/** Self-contained nav for the guide (a "guide menu") — does not touch the
 *  shared layout, so it can't clash with concurrent header work. */
function GuideNav() {
  return (
    <nav
      aria-label="Guide navigation"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/70 px-4 py-3 shadow-sm backdrop-blur"
    >
      <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
        <span aria-hidden="true" className="text-xl">🛡️</span>
        MindGuard
      </Link>
      <ul className="flex items-center gap-1 text-sm font-medium">
        <li>
          <Link href="/" className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
            Home
          </Link>
        </li>
        <li>
          <Link href="/guide" aria-current="page" className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800">
            Guide
          </Link>
        </li>
        <li>
          <a href="#safety" className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
            Safety
          </a>
        </li>
        <li>
          <Link href="/" className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-3 py-1.5 font-semibold text-white shadow-sm hover:from-emerald-600 hover:to-teal-700">
            Start
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export default function GuidePage() {
  return (
    <div className="space-y-8">
      <GuideNav />

      {/* Intro / hero — calming gradient for a relaxing, wellness feel */}
      <section
        aria-labelledby="guide-hero"
        className="overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-sky-50 to-indigo-50 p-8 shadow-sm"
      >
        <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 shadow-sm backdrop-blur">
          <span aria-hidden="true">🌿</span> A calm space for exam season
        </p>
        <h1 id="guide-hero" className="mt-4 max-w-2xl text-3xl font-bold leading-tight text-slate-900">
          Your private wellness companion for exam season
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700">
          MindGuard helps students preparing for high-stakes exams (NEET, JEE,
          CUET, CA, GATE, UPSC) track and improve their well-being. You journal
          how you feel; MindGuard uncovers stress triggers and emotional
          patterns, then offers tailored coping strategies, adaptive mindfulness,
          and an always-available companion to talk to — safely and privately.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-emerald-600 hover:to-teal-700"
          >
            Start journaling
          </Link>
          <a
            href="#safety"
            className="rounded-xl border border-slate-300 bg-white/80 px-5 py-2.5 text-sm font-semibold text-slate-700 backdrop-blur transition hover:bg-white"
          >
            Safety &amp; helplines
          </a>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="space-y-4">
        <SectionHeading id="how">How it works</SectionHeading>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <li
              key={s.n}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800"
              >
                {s.n}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                <span className="sr-only">Step {s.n}: </span>
                {s.title}
              </h3>
              <p className="mt-1 text-sm text-slate-700">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section aria-labelledby="features" className="space-y-4">
        <SectionHeading id="features">What you get</SectionHeading>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li
              key={f.title}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span aria-hidden="true" className="text-lg">
                  {f.icon}
                </span>
                {f.title}
              </p>
              <p className="mt-1 text-sm text-slate-700">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Privacy */}
      <section aria-labelledby="privacy" className="space-y-3 rounded-lg border border-slate-200 bg-white p-6">
        <SectionHeading id="privacy">Your privacy</SectionHeading>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Every entry is scoped to your identity — others can never see it.</li>
          <li>Your journal text is treated as private data and is never used to train anything.</li>
          <li>
            You can <strong>export</strong> everything you&apos;ve written, or{' '}
            <strong>permanently erase</strong> all of it, at any time from the
            dashboard.
          </li>
        </ul>
      </section>

      {/* Safety */}
      <section
        id="safety"
        aria-labelledby="safety-heading"
        className="space-y-3 rounded-lg border-2 border-red-200 bg-red-50 p-6 text-red-900"
      >
        <h2 id="safety-heading" className="flex items-center gap-2 text-xl font-bold">
          <span aria-hidden="true">❤️</span>
          You&apos;re not alone — support is here
        </h2>
        <p className="text-sm">
          MindGuard is a supportive, educational peer-companion — not a substitute
          for professional clinical care. If you ever feel unsafe, please reach
          out right now. These free, confidential helplines are available:
        </p>
        <ul className="space-y-1 text-sm">
          {HELPLINES.map((h) => (
            <li key={h.name}>
              <strong>{h.name}:</strong>{' '}
              <a className="font-semibold underline" href={`tel:${h.contact.replace(/[^0-9]/g, '')}`}>
                {h.contact}
              </a>{' '}
              — {h.detail}
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center">
        <Link href="/" className="text-sm font-semibold text-brand-700 underline">
          ← Back to MindGuard
        </Link>
      </p>
    </div>
  );
}
