'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * @fileoverview Progressive-enhancement voice dictation (Web Speech API).
 *
 * Renders NOTHING when the browser lacks support (Firefox, older Safari). When
 * supported it (1) explicitly requests microphone permission via getUserMedia so
 * the prompt is reliable, (2) starts recognition, and (3) reports EVERY outcome
 * with a specific, accessible `aria-live` message (permission blocked, no speech,
 * offline, insecure context…). Requires a secure context (HTTPS or localhost).
 */

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
}
type SpeechCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechCtor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

function messageForError(code: string | undefined): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone is blocked. Allow mic access in your browser’s site settings, then try again.';
    case 'no-speech':
      return 'Didn’t hear anything — tap and speak again.';
    case 'audio-capture':
      return 'No microphone found. Plug one in and try again.';
    case 'network':
      return 'Voice needs an internet connection — please retry.';
    case 'aborted':
      return '';
    default:
      return 'Voice input had a problem — please try again.';
  }
}

export function VoiceButton({
  onText,
  label = 'Dictate',
}: {
  onText: (text: string) => void;
  label?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSupported(Boolean(getCtor()));
    return () => recRef.current?.stop();
  }, []);

  async function toggle() {
    const Ctor = getCtor();
    if (!Ctor) return;

    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    // 1) Secure context + explicit microphone permission (reliable prompt).
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('Voice needs a secure page (https or localhost).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop()); // release; recognition reacquires
    } catch {
      setStatus(
        'Microphone permission was blocked. Allow it in your browser’s site settings, then try again.',
      );
      return;
    }

    // 2) Start recognition with full outcome reporting.
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result && result[0]) text += result[0].transcript;
      }
      if (text) {
        onText(text);
        setStatus('Added your words.');
      } else {
        setStatus('Didn’t catch that — please try again.');
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = (event) => {
      setListening(false);
      setStatus(messageForError(event?.error));
    };
    try {
      recRef.current = rec;
      rec.start();
      setListening(true);
      setStatus('Listening… tap to stop.');
    } catch {
      setListening(false);
      setStatus('Could not start the microphone.');
    }
  }

  if (!supported) return null;

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-pressed={listening}
        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50"
      >
        <span aria-hidden="true">🎤</span>{' '}
        {listening ? 'Listening… tap to stop' : label}
      </button>
      <span role="status" aria-live="polite" className="text-xs text-slate-500">
        {status}
      </span>
    </span>
  );
}
