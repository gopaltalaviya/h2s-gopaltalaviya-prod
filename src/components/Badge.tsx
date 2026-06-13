import type { DisplayMeta } from '@/lib/shared/display';

/**
 * Status badge. Renders ICON + TEXT (never colour-only). The icon is decorative
 * (aria-hidden); the text label carries the meaning for assistive tech.
 */
export function Badge({ meta }: { meta: DisplayMeta }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${meta.className}`}
    >
      <span aria-hidden="true">{meta.icon}</span>
      <span>{meta.label}</span>
    </span>
  );
}
