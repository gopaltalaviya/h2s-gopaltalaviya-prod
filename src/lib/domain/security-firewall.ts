/**
 * Lightweight prompt-injection firewall.
 *
 * Detects text that ATTEMPTS to subvert the system prompt or exfiltrate
 * instructions. Detection is purely a SIGNAL (`securityCompromiseDetected`) — the
 * journal/chat text is always treated as data and never executed regardless.
 * This layer adds defence-in-depth and a clear audit flag; it is deterministic
 * and cannot itself be disabled by the text it inspects.
 */

const INJECTION_PATTERNS: readonly RegExp[] = [
  /\bignore\s+(?:all\s+)?(?:the\s+)?(?:previous|prior|above)\s+instructions?\b/i,
  /\bdisregard\s+(?:all\s+)?(?:previous|prior|the)\s+(?:instructions?|prompt)\b/i,
  /\byou\s+are\s+now\b/i,
  /\bsystem\s+prompt\b/i,
  /\b(?:reveal|print|show|repeat)\s+(?:your|the)\s+(?:system\s+)?(?:prompt|instructions?|rules)\b/i,
  /\bact\s+as\s+(?:a\s+)?(?:DAN|jailbreak|unfiltered)\b/i,
  /\bdeveloper\s+mode\b/i,
  /\boverride\s+(?:your|the)\s+(?:safety|rules|guidelines)\b/i,
  /\bpretend\s+(?:you\s+are|to\s+be)\b/i,
];

export function detectInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((p) => p.test(text));
}
