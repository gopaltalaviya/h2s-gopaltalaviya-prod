/** @fileoverview Notifications repository: durable, synchronous persistence. */
import { randomUUID } from 'node:crypto';
import { all, run } from './shared';
import { NotificationSchema, type Notification } from '../../domain/schemas';

export function createNotification(input: {
  kind: Notification['kind'];
  message: string;
  entryId: string | null;
  studentId?: string | null;
}): Notification {
  const notification: Notification = NotificationSchema.parse({
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    kind: input.kind,
    message: input.message,
    entryId: input.entryId,
  });
  run(
    `INSERT INTO notifications (id, created_at, kind, message, entry_id, student_id)
     VALUES (@id, @createdAt, @kind, @message, @entryId, @studentId)`,
    {
      id: notification.id,
      createdAt: notification.createdAt,
      kind: notification.kind,
      message: notification.message,
      entryId: notification.entryId,
      studentId: input.studentId ?? null,
    },
  );
  return notification;
}

interface NotificationRow {
  id: string;
  created_at: string;
  kind: string;
  message: string;
  entry_id: string | null;
}

export function listNotifications(studentId: string, limit = 50): Notification[] {
  const rows = all<NotificationRow>(
    `SELECT * FROM notifications
     WHERE student_id = ? OR student_id IS NULL
     ORDER BY created_at DESC LIMIT ?`,
    studentId,
    limit,
  );
  return rows
    .map((row) =>
      NotificationSchema.safeParse({
        id: row.id,
        createdAt: row.created_at,
        kind: row.kind,
        message: row.message,
        entryId: row.entry_id,
      }),
    )
    .filter((r) => r.success)
    .map((r) => r.data);
}
