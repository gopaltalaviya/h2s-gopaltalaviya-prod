import type { Metadata } from 'next';
import Link from 'next/link';
import { InfoCard, InfoPageShell } from '@/components/InfoNav';

export const metadata: Metadata = {
  title: 'About — MindGuard',
  description:
    'Why MindGuard exists: helping students protect their mental well-being during high-stakes exams.',
};

export default function AboutPage() {
  return (
    <InfoPageShell
      current="/about"
      title="About MindGuard"
      intro="Millions of students preparing for NEET, JEE, CUET, CA, GATE, and UPSC face intense stress, burnout, and self-doubt. MindGuard is a calm, always-available companion built to help them notice what they feel — and feel a little less alone."
    >
      <InfoCard id="problem" heading="The problem">
        <p>
          High-stakes exam preparation can quietly erode well-being. Standard
          trackers count moods but miss the hidden triggers and emotional
          patterns underneath. Students often don&apos;t have a safe, private,
          judgement-free place to put their stress into words.
        </p>
      </InfoCard>

      <InfoCard id="approach" heading="Our approach">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Listen:</strong> open-ended journaling and mood logs (type or speak).</li>
          <li><strong>Understand:</strong> GenAI surfaces hidden stress triggers, sentiment, and a stress score.</li>
          <li><strong>Support:</strong> tailored coping strategies, adaptive mindfulness, and a warm companion chat.</li>
          <li><strong>Protect:</strong> a deterministic safety layer that instantly surfaces real helplines on crisis signals.</li>
        </ul>
      </InfoCard>

      <InfoCard id="trust" heading="Built to be trustworthy">
        <p>
          Safety and privacy come first: crisis detection never depends on the
          AI, your data is scoped only to you, AI output is validated before it
          is ever shown, and you can export or erase everything at any time.
        </p>
      </InfoCard>

      <InfoCard id="cta" heading="Ready to begin?">
        <p>
          Your private space takes a moment to set up — sign up with an email and
          a password, and you’re in.
        </p>
        <p className="pt-1">
          <Link
            href="/"
            className="inline-block rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-emerald-600 hover:to-teal-700"
          >
            Start journaling
          </Link>
        </p>
      </InfoCard>
    </InfoPageShell>
  );
}
