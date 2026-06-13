import type { Metadata } from 'next';
import { InfoCard, InfoPageShell } from '@/components/InfoNav';

export const metadata: Metadata = {
  title: 'FAQ — MindGuard',
  description: 'Answers to common questions about MindGuard: privacy, safety, cost, and how it works.',
};

interface Qa {
  readonly q: string;
  readonly a: React.ReactNode;
}

const FAQS: readonly Qa[] = [
  {
    q: 'Is MindGuard a doctor or therapist?',
    a: 'No. It is a supportive, educational companion — not a clinician, diagnosis, or treatment. For any clinical concern, please see a qualified professional.',
  },
  {
    q: 'Is my journal private?',
    a: 'Yes. Every entry is scoped to your identity via a signed session cookie. No other user can see, re-analyse, or attach anything to your data, and your text is never used to train any model.',
  },
  {
    q: 'What happens if I write something about self-harm?',
    a: 'A deterministic safety layer (independent of the AI) detects crisis signals and immediately surfaces real helplines, flooring the response to an urgent, supportive message. Safety never depends on a model being available.',
  },
  {
    q: 'Does it cost anything?',
    a: 'No. It is a free educational project. If an AI key is configured it uses Claude for richer responses; without one it falls back to a fully offline engine of the same shape.',
  },
  {
    q: 'Do I need to create an account?',
    a: 'Yes — a quick sign-up with your name, email, and a password creates your private space. You can export or erase everything whenever you want.',
  },
  {
    q: 'Which exams is it for?',
    a: 'It is tuned for high-stakes Indian exams — NEET, JEE, CUET, CA, GATE, and UPSC — but anyone facing exam stress can benefit.',
  },
  {
    q: 'Can I use my voice instead of typing?',
    a: 'Yes. The Dictate button uses your browser&apos;s speech recognition so you can simply talk when you do not feel like typing.',
  },
];

export default function FaqPage() {
  return (
    <InfoPageShell
      current="/faq"
      title="Frequently asked questions"
      intro="Quick answers about how MindGuard works, what it is (and is not), and how your data is protected."
    >
      <div className="space-y-4">
        {FAQS.map((item, i) => (
          <InfoCard key={i} heading={item.q}>
            <p>{item.a}</p>
          </InfoCard>
        ))}
      </div>
    </InfoPageShell>
  );
}
