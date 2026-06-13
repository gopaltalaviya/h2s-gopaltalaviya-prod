import { detectCrisis } from '../domain/crisis';
import { detectInjection } from '../domain/security-firewall';
import {
  buildCrisisReply,
  generateCompanionReply,
} from '../domain/chat-engine';
import {
  ChatReplySchema,
  type ChatReply,
  type ChatRequest,
  type Engine,
  type Identity,
} from '../domain/schemas';
import {
  addMessage,
  createConversation,
  getConversation,
  listMessages,
  recentEntries,
} from './repository';
import { notify } from './notify';

/**
 * Orchestrates one companion turn, fully SCOPED to the student:
 *  1. resolve/create their conversation (never another student's),
 *  2. persist the user message,
 *  3. run the non-bypassable crisis safety layer on the message,
 *  4. crisis → deterministic helpline reply + durable urgent notification;
 *     else → AI-first companion reply with deterministic fallback,
 *  5. persist + return the validated assistant message.
 */
export async function handleChat(
  identity: Identity,
  request: ChatRequest,
): Promise<ChatReply> {
  // Resolve conversation scoped to this student; unknown/foreign id → start fresh.
  let conversationId = request.conversationId
    ? getConversation(request.conversationId, identity.studentId)?.id
    : undefined;
  if (!conversationId) {
    conversationId = createConversation(identity.studentId, request.entryId ?? null);
  }

  addMessage(conversationId, 'user', request.message);

  const crisis = detectCrisis(request.message);
  const securityCompromiseDetected = detectInjection(request.message);
  const context = recentEntries(identity.studentId, 5);

  let replyText: string;
  let engine: Engine = 'deterministic';

  if (crisis.isCrisis) {
    // LLM bypassed — locked safe response.
    replyText = buildCrisisReply(crisis.helplines);
    notify({
      kind: 'urgent-checkin',
      message: 'Urgent check-in: crisis signals detected in companion chat.',
      entryId: null,
      studentId: identity.studentId,
    });
  } else if (securityCompromiseDetected) {
    // Injection attempt — safe canned reply, no model call.
    replyText =
      "I'm here to support your wellbeing, so I'll gently set that aside. How are you actually feeling about your studies right now?";
    notify({
      kind: 'security',
      message: 'Prompt-injection attempt detected in companion chat (handled safely).',
      entryId: null,
      studentId: identity.studentId,
    });
  } else {
    const history = listMessages(conversationId);
    const out = await generateCompanionReply({
      userMessage: request.message,
      context,
      history,
    });
    replyText = out.text;
    engine = out.engine;
  }

  const message = addMessage(conversationId, 'assistant', replyText);

  return ChatReplySchema.parse({
    conversationId,
    message,
    crisisFlag: crisis.isCrisis,
    securityCompromiseDetected,
    helplines: crisis.helplines,
    engine,
  });
}
