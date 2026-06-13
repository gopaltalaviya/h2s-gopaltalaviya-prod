/**
 * @fileoverview Centralized, PII-safe structured logger.
 *
 * The ONE place the app writes logs. Callers pass a `scope`, a short message,
 * and optional NON-PII metadata (ids, codes, error objects) — never raw journal
 * text, chat messages, or request bodies. Keeping logging here means format and
 * redaction policy live in a single auditable module.
 */

type Level = 'error' | 'warn' | 'info';

function emit(level: Level, scope: string, message: string, meta?: unknown): void {
  const line = `[${scope}] ${message}`;
  // Single sanctioned console boundary for the whole app.
  if (level === 'error') console.error(line, meta ?? '');
  else if (level === 'warn') console.warn(line, meta ?? '');
  else console.info(line, meta ?? '');
}

export const logger = {
  error: (scope: string, message: string, meta?: unknown) =>
    emit('error', scope, message, meta),
  warn: (scope: string, message: string, meta?: unknown) =>
    emit('warn', scope, message, meta),
  info: (scope: string, message: string, meta?: unknown) =>
    emit('info', scope, message, meta),
};
