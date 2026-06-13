/**
 * @fileoverview Single source of truth for Anthropic / LLM configuration,
 * shared by the analysis engine and the chat engine (no copy-pasted constants).
 */

export const DEFAULT_MODEL = 'claude-haiku-4-5';
export const ANALYSIS_MAX_TOKENS = 700;
export const CHAT_MAX_TOKENS = 400;
export const LLM_TIMEOUT_MS = 8000;

/** The configured model, or the default. */
export function resolveModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}
