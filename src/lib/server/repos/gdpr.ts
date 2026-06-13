/** @fileoverview GDPR/DPDP repository: scoped data export + right-to-erasure. */
import { all, run } from './shared';
import { getDb } from '../db';

/** Full export of a student's own data (right-to-access). Scoped. */
export function exportStudentData(studentId: string): Record<string, unknown> {
  const entries = all<{ id: string }>(
    'SELECT * FROM entries WHERE student_id = ? ORDER BY created_at ASC',
    studentId,
  );
  const conversations = all<{ id: string }>(
    'SELECT * FROM conversations WHERE student_id = ?',
    studentId,
  );
  const convIds = conversations.map((c) => c.id);
  const messages = convIds.length
    ? all(
        `SELECT * FROM messages WHERE conversation_id IN (${convIds
          .map(() => '?')
          .join(',')}) ORDER BY created_at ASC`,
        ...convIds,
      )
    : [];
  const entryIds = entries.map((e) => e.id);
  const feedback = entryIds.length
    ? all(
        `SELECT * FROM feedback WHERE entry_id IN (${entryIds
          .map(() => '?')
          .join(',')})`,
        ...entryIds,
      )
    : [];
  const notifications = all(
    'SELECT * FROM notifications WHERE student_id = ?',
    studentId,
  );
  return {
    exportedAt: new Date().toISOString(),
    studentId,
    entries,
    conversations,
    messages,
    feedback,
    notifications,
  };
}

/** Right-to-erasure: delete ALL of a student's data atomically. Scoped. */
export function deleteStudentData(studentId: string): void {
  const tx = getDb().transaction(() => {
    run(
      'DELETE FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE student_id = ?)',
      studentId,
    );
    run('DELETE FROM conversations WHERE student_id = ?', studentId);
    run(
      'DELETE FROM feedback WHERE entry_id IN (SELECT id FROM entries WHERE student_id = ?)',
      studentId,
    );
    run('DELETE FROM notifications WHERE student_id = ?', studentId);
    run('DELETE FROM entries WHERE student_id = ?', studentId);
    run('DELETE FROM students WHERE id = ?', studentId);
  });
  tx();
}
