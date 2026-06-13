/** @fileoverview Chat repository: scoped conversations + messages. */
import { randomUUID } from 'node:crypto';
import { all, get, run } from './shared';
import { ChatMessageSchema, type ChatMessage, type ChatRole } from '../../domain/schemas';

export function createConversation(studentId: string, entryId: string | null): string {
  const id = randomUUID();
  run(
    'INSERT INTO conversations (id, created_at, student_id, entry_id) VALUES (?,?,?,?)',
    id,
    new Date().toISOString(),
    studentId,
    entryId,
  );
  return id;
}

export function getConversation(
  id: string,
  studentId: string,
): { id: string; entryId: string | null } | null {
  const row = get<{ id: string; entry_id: string | null }>(
    'SELECT id, entry_id FROM conversations WHERE id = ? AND student_id = ?',
    id,
    studentId,
  );
  return row ? { id: row.id, entryId: row.entry_id } : null;
}

export function addMessage(
  conversationId: string,
  role: ChatRole,
  content: string,
): ChatMessage {
  const message: ChatMessage = ChatMessageSchema.parse({
    id: randomUUID(),
    conversationId,
    role,
    content,
    createdAt: new Date().toISOString(),
  });
  run(
    'INSERT INTO messages (id, created_at, conversation_id, role, content) VALUES (?,?,?,?,?)',
    message.id,
    message.createdAt,
    conversationId,
    role,
    content,
  );
  return message;
}

interface MessageRow {
  id: string;
  created_at: string;
  conversation_id: string;
  role: string;
  content: string;
}

export function listMessages(conversationId: string): ChatMessage[] {
  const rows = all<MessageRow>(
    'SELECT id, created_at, conversation_id, role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
    conversationId,
  );
  return rows
    .map((row) =>
      ChatMessageSchema.safeParse({
        id: row.id,
        conversationId: row.conversation_id,
        role: row.role,
        content: row.content,
        createdAt: row.created_at,
      }),
    )
    .filter((r) => r.success)
    .map((r) => r.data);
}
