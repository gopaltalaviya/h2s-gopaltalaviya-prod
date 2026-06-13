import { logger } from '../shared/logger';
import type { NOTIFICATION_KINDS } from './schemas';

/**
 * Asynchronous, event-driven notification engine.
 *
 * Emitting a notification is NON-BLOCKING: handlers run on the microtask queue
 * and their errors are swallowed (logged server-side only). A slow or failing
 * notification sink can therefore never block or crash the primary request
 * pipeline (analyze / feedback) — matching the brief's resilience guardrail.
 */

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export interface NotificationInput {
  readonly kind: NotificationKind;
  readonly message: string;
  readonly entryId: string | null;
}

type Handler = (input: NotificationInput) => void | Promise<void>;

const handlers: Handler[] = [];
let pendingTasks: Promise<void>[] = [];

/** Register a sink (e.g. persistence). Idempotent per function reference. */
export function onNotification(handler: Handler): void {
  if (!handlers.includes(handler)) handlers.push(handler);
}

/** Fire-and-forget. The caller never awaits this. */
export function emitNotification(input: NotificationInput): void {
  const task = Promise.resolve().then(async () => {
    for (const handler of handlers) {
      try {
        await handler(input);
      } catch (error) {
        // Never propagate — notifications are best-effort.
        logger.error('notifications', 'handler failed', error);
      }
    }
  });
  pendingTasks.push(task);
}

/** Await all in-flight notification tasks (used by tests / graceful shutdown). */
export async function flushNotifications(): Promise<void> {
  const tasks = pendingTasks;
  pendingTasks = [];
  await Promise.allSettled(tasks);
}
