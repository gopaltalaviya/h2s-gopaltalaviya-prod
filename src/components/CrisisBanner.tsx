import type { HelplineResource } from '@/lib/domain/crisis';

/**
 * Surfaced whenever the safety layer detects crisis signals. Rendered as an
 * alert region so assistive tech announces it immediately.
 */
export function CrisisBanner({
  helplines,
}: {
  helplines: readonly HelplineResource[];
}) {
  if (helplines.length === 0) return null;
  return (
    <section
      role="alert"
      className="rounded-lg border-2 border-red-300 bg-red-50 p-4 text-red-900"
      aria-label="Immediate support resources"
    >
      <h3 className="flex items-center gap-2 text-base font-bold">
        <span aria-hidden="true">❤️</span>
        You are not alone — please reach out right now
      </h3>
      <p className="mt-1 text-sm">
        It sounds like you are going through something really hard. Talking to
        someone can help. These free, confidential helplines are available:
      </p>
      <ul className="mt-2 space-y-1 text-sm">
        {helplines.map((h) => (
          <li key={h.name}>
            <strong>{h.name}:</strong>{' '}
            <a className="font-semibold underline" href={`tel:${h.contact}`}>
              {h.contact}
            </a>{' '}
            — {h.detail}
          </li>
        ))}
      </ul>
    </section>
  );
}
