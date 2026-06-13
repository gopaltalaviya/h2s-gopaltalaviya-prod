'use client';

import { useState } from 'react';

/**
 * Copy-to-clipboard with an accessible confirmation announced via aria-live.
 * Degrades gracefully if the Clipboard API is unavailable.
 */
export function CopyButton({
  text,
  label = 'Copy',
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        {label}
      </button>
      <span aria-live="polite" className="text-xs text-emerald-700">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </span>
  );
}
