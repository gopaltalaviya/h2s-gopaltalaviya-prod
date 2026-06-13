import { after } from 'next/server';
import { createNotification } from './repository';
import { emitNotification } from '../domain/notifications';
import type { Notification } from '../domain/schemas';

/** Run best-effort work after the response flushes; fall back to inline. */
function afterResponse(fn: () => void): void {
  try {
    after(fn);
  } catch {
    fn();
  }
}

/**
 * Emit a notification DURABLY.
 *
 * The DB write is SYNCHRONOUS (better-sqlite3 is synchronous) and completes
 * BEFORE the request handler returns — so a crisis/high-risk notification can
 * never be lost if the serverless instance freezes after responding (fixes the
 * v1 fire-and-forget bug). The async emitter is then triggered only for OPTIONAL
 * external fan-out (email/push), and is best-effort / non-blocking.
 */
export function notify(input: {
  kind: Notification['kind'];
  message: string;
  entryId: string | null;
  studentId?: string | null;
}): Notification {
  const persisted = createNotification(input); // synchronous + durable
  // External fan-out runs AFTER the response flushes (Vercel `after()`),
  // so it never blocks the request and is not lost to fire-and-forget.
  afterResponse(() =>
    emitNotification({
      kind: input.kind,
      message: input.message,
      entryId: input.entryId,
    }),
  );
  return persisted;
}
