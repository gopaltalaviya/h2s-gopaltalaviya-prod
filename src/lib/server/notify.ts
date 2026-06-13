import { createNotification } from './repository';
import { emitNotification } from '../domain/notifications';
import type { Notification } from '../domain/schemas';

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
  emitNotification({
    kind: input.kind,
    message: input.message,
    entryId: input.entryId,
  }); // best-effort external delivery
  return persisted;
}
