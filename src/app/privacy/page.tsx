import type { Metadata } from 'next';
import { InfoCard, InfoPageShell } from '@/components/InfoNav';

export const metadata: Metadata = {
  title: 'Privacy Policy — MindGuard',
  description:
    'How MindGuard handles your journal entries, mood logs, and personal data — with privacy by design.',
};

export default function PrivacyPage() {
  return (
    <InfoPageShell
      current="/privacy"
      title="Privacy Policy"
      intro="Your well-being is personal. MindGuard is built privacy-first: your entries are scoped only to you, never sold, and never used to train models. This page explains exactly what we store and the control you have."
    >
      <InfoCard id="collect" heading="What we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Identity:</strong> a display name and email you provide once to create your private space.</li>
          <li><strong>Journal entries &amp; mood logs:</strong> the text you write and the mood/sleep/study values you choose to share.</li>
          <li><strong>Derived wellness insights:</strong> the stress category, score, sentiment, and coping suggestions generated from your entries.</li>
          <li><strong>Optional exam details:</strong> exam type and date, used only to tailor timing-aware guidance.</li>
        </ul>
      </InfoCard>

      <InfoCard id="use" heading="How we use it">
        <ul className="list-disc space-y-1 pl-5">
          <li>To analyse your entry and give you tailored coping strategies, mindfulness, and companion replies.</li>
          <li>To show <em>you</em> your own trends over time (mood, streaks, triggers).</li>
          <li>To surface crisis helplines instantly if self-harm signals are detected.</li>
        </ul>
        <p>We do <strong>not</strong> sell your data, show you ads, or use your private text to train any model.</p>
      </InfoCard>

      <InfoCard id="scope" heading="Data isolation">
        <p>
          Every entry is scoped to your identity via a signed, httpOnly session
          cookie. Another user can never read, re-analyse, or attach anything to
          your data — even with a direct link. Reads and writes that aren&apos;t
          yours are rejected.
        </p>
      </InfoCard>

      <InfoCard id="rights" heading="Your rights & control">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Export:</strong> download everything you&apos;ve written at any time.</li>
          <li><strong>Erasure:</strong> permanently delete all of your data with one action — no questions asked.</li>
          <li><strong>Minimal retention:</strong> we keep only what&apos;s needed to power your dashboard.</li>
        </ul>
      </InfoCard>

      <InfoCard id="security" heading="Security">
        <p>
          Input is strictly validated, all database access is parameterised, and
          a Content-Security-Policy plus standard hardening headers protect the
          app. Your AI provider key (if configured) is read server-side only and
          is never exposed to the browser.
        </p>
      </InfoCard>

      <InfoCard id="note" heading="Project note">
        <p>
          MindGuard is an educational wellness project built for a hackathon. It
          is a supportive companion, not a medical or clinical service, and not a
          replacement for professional care.
        </p>
      </InfoCard>
    </InfoPageShell>
  );
}
