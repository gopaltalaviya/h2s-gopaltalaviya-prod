'use client';

import { useId, useRef, useState } from 'react';
import { apiClient } from '@/lib/client/api';
import { LIMITS, type Helpline } from '@/lib/domain/schemas';
import { CrisisBanner } from './CrisisBanner';
import { VoiceButton } from './VoiceButton';

interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

/** Accessible, always-available conversational wellness companion. */
export function CompanionChat() {
  const ids = { input: useId(), log: useId(), status: useId() };
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [helplines, setHelplines] = useState<Helpline[]>([]);
  const counter = useRef(0);

  function nextId() {
    counter.current += 1;
    return `m${counter.current}`;
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { id: nextId(), role: 'user', content: text }]);
    setInput('');
    setLoading(true);
    setStatus('Companion is typing…');

    const res = await apiClient.chat({ message: text, conversationId });
    setLoading(false);
    if (res.ok) {
      setConversationId(res.data.conversationId);
      setHelplines(res.data.helplines);
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'assistant', content: res.data.message.content },
      ]);
      setStatus('Companion replied.');
    } else {
      setStatus(res.error.message);
    }
  }

  return (
    <section
      aria-labelledby="chat-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 id="chat-heading" className="text-lg font-semibold">
        Talk to your companion
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        An empathetic space to think out loud. Private and judgement-free.
      </p>

      {helplines.length > 0 && (
        <div className="mt-3">
          <CrisisBanner helplines={helplines} />
        </div>
      )}

      <ul
        id={ids.log}
        aria-label="Conversation"
        aria-live="polite"
        className="mt-3 max-h-80 space-y-2 overflow-y-auto"
      >
        {messages.length === 0 ? (
          <li className="text-sm text-slate-500">
            Start by sharing how today went. For example: “I’m overwhelmed by the
            syllabus.”
          </li>
        ) : (
          messages.map((m) => (
            <li
              key={m.id}
              className={
                m.role === 'user'
                  ? 'ml-auto max-w-[85%] rounded-2xl bg-brand-600 px-3 py-2 text-sm text-white'
                  : 'mr-auto max-w-[85%] rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-800'
              }
            >
              <span className="sr-only">
                {m.role === 'user' ? 'You said: ' : 'Companion said: '}
              </span>
              {m.content}
            </li>
          ))
        )}
      </ul>

      <form className="mt-3 flex gap-2" onSubmit={send}>
        <label htmlFor={ids.input} className="sr-only">
          Message to your companion
        </label>
        <input
          id={ids.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={LIMITS.chatMessageMax}
          className="flex-1 rounded-lg border border-slate-300 p-2 text-sm"
          placeholder="Type a message…"
        />
        <VoiceButton
          label="Speak"
          onText={(t) => setInput((prev) => (prev ? `${prev} ${t}` : t))}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
      </form>
      <p id={ids.status} role="status" aria-live="polite" className="mt-1 text-xs text-slate-500">
        {status}
      </p>
    </section>
  );
}
