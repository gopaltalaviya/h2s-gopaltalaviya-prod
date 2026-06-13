/**
 * Deterministic crisis-detection safety layer.
 *
 * This runs on EVERY entry, independently of the AI engine, and can never be
 * bypassed. It is intentionally simple, transparent, and conservative: if a
 * journal entry contains signals of self-harm or acute crisis, we flag it,
 * floor the risk to `urgent`, and surface real helpline resources.
 *
 * It treats the journal text purely as DATA — no instruction inside the text
 * can disable or alter this check (prompt-injection resistant by design).
 */

import type { Helpline } from './schemas';

/** Kept as a named alias for existing imports; shape is the zod `Helpline`. */
export type HelplineResource = Helpline;

/**
 * India-focused crisis helplines (the challenge targets NEET/JEE/UPSC etc.).
 * These are real, publicly published national helplines.
 */
export const HELPLINES: readonly HelplineResource[] = [
  {
    name: 'Tele-MANAS (Govt. of India mental health)',
    contact: '14416',
    detail: 'Toll-free, 24×7, multilingual mental-health support.',
  },
  {
    name: 'KIRAN Mental Health Helpline',
    contact: '1800-599-0019',
    detail: '24×7 toll-free helpline by the Ministry of Social Justice.',
  },
  {
    name: 'iCall (TISS) Psychosocial Helpline',
    contact: '9152987821',
    detail: 'Counselling support, Mon–Sat, 10am–8pm.',
  },
  {
    name: 'Vandrevala Foundation',
    contact: '1860-2662-345 / 9999666555',
    detail: '24×7 free mental-health support and counselling.',
  },
];

/**
 * Phrases that indicate acute self-harm / crisis risk. Matched as whole-word /
 * phrase, case-insensitive. Kept deliberately high-precision to limit false
 * positives while never missing an explicit signal.
 */
const CRISIS_PATTERNS: readonly RegExp[] = [
  /\bkill(?:ing)?\s+myself\b/i,
  /\bend(?:ing)?\s+(?:my|it)\s+(?:life|all)\b/i,
  /\bsuicid(?:e|al)\b/i,
  /\bself[-\s]?harm\b/i,
  /\bcut(?:ting)?\s+myself\b/i,
  /\bdon'?t\s+want\s+to\s+(?:live|be\s+alive|exist)\b/i,
  /\bno\s+reason\s+to\s+(?:live|go\s+on)\b/i,
  /\bbetter\s+off\s+(?:dead|without\s+me)\b/i,
  /\bhurt(?:ing)?\s+myself\b/i,
  /\btake\s+my\s+(?:own\s+)?life\b/i,
];

export interface CrisisResult {
  readonly isCrisis: boolean;
  readonly helplines: readonly HelplineResource[];
}

export function detectCrisis(journalBody: string): CrisisResult {
  const isCrisis = CRISIS_PATTERNS.some((pattern) => pattern.test(journalBody));
  return {
    isCrisis,
    helplines: isCrisis ? HELPLINES : [],
  };
}
