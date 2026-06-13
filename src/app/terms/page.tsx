import type { Metadata } from 'next';
import Link from 'next/link';
import { InfoCard, InfoPageShell } from '@/components/InfoNav';

export const metadata: Metadata = {
  title: 'Terms of Use — MindGuard',
  description:
    'The terms for using MindGuard, an educational, non-clinical student wellness companion.',
};

export default function TermsPage() {
  return (
    <InfoPageShell
      current="/terms"
      title="Terms of Use"
      intro="By using MindGuard you agree to these terms. They exist to keep you safe and set clear expectations about what this tool is — and is not."
    >
      <InfoCard id="nature" heading="1. What MindGuard is">
        <p>
          MindGuard is a supportive, educational peer-companion for students
          during exams. It offers general well-being guidance and reflection
          prompts. It is <strong>not</strong> a medical device, therapy, or a
          substitute for professional clinical care.
        </p>
      </InfoCard>

      <InfoCard id="emergency" heading="2. Not for emergencies">
        <p>
          MindGuard cannot provide emergency help. If you are in danger or
          experiencing a crisis, contact a helpline (see the Guide) or your local
          emergency services immediately. The app surfaces crisis resources but
          does not replace them.
        </p>
      </InfoCard>

      <InfoCard id="responsibilities" heading="3. Your responsibilities">
        <ul className="list-disc space-y-1 pl-5">
          <li>Use the tool for your own personal well-being and reflection.</li>
          <li>Do not attempt to misuse, attack, or overload the service.</li>
          <li>Seek qualified professional help for any clinical concern.</li>
        </ul>
      </InfoCard>

      <InfoCard id="content" heading="4. Your content">
        <p>
          You own what you write. You grant MindGuard permission to process your
          entries solely to provide the features described in the{' '}
          <Link className="font-semibold text-emerald-700 underline" href="/privacy">Privacy Policy</Link>.
          You can export or permanently erase your data at any time.
        </p>
      </InfoCard>

      <InfoCard id="warranty" heading="5. No warranty & limitation of liability">
        <p>
          The service is provided &ldquo;as is&rdquo;, without warranties of any
          kind. AI-generated suggestions may be imperfect; use your judgement. To
          the fullest extent permitted by law, the project authors are not liable
          for any decisions made based on the app&apos;s output.
        </p>
      </InfoCard>

      <InfoCard id="changes" heading="6. Changes">
        <p>
          As an evolving educational project, these terms and the features may
          change. Continued use after an update means you accept the revised
          terms.
        </p>
      </InfoCard>
    </InfoPageShell>
  );
}
