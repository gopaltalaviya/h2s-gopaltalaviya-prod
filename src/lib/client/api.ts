import type {
  Analytics,
  AnalyzeRequest,
  ApiResponse,
  ChatReply,
  ChatRequest,
  EntriesPage,
  Entry,
  Feedback,
  FeedbackRequest,
  Identity,
  IdentifyRequest,
  Notification,
} from '@/lib/domain/schemas';
import type { CrisisResult } from '@/lib/domain/crisis';

/**
 * Thin, typed client for the MindGuard API. All requests are same-origin and
 * send JSON. Responses use the standard `{ ok, data | error }` envelope.
 */

export interface AnalyzeResponse {
  entry: Entry;
  crisis: CrisisResult;
  securityCompromiseDetected: boolean;
  downtrend: boolean;
}

export interface EntriesResponse extends EntriesPage {
  analytics: Analytics;
}

async function request<T>(
  input: string,
  init?: RequestInit,
): Promise<ApiResponse<T>> {
  try {
    const res = await fetch(input, {
      ...init,
      headers: { 'content-type': 'application/json', ...init?.headers },
      credentials: 'same-origin',
    });
    return (await res.json()) as ApiResponse<T>;
  } catch {
    return {
      ok: false,
      error: { code: 'network_error', message: 'Network error. Please retry.' },
    };
  }
}

export const apiClient = {
  me: () => request<{ identity: Identity | null }>('/api/me'),

  identify: (body: IdentifyRequest) =>
    request<{ identity: Identity }>('/api/identify', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  analyze: (body: AnalyzeRequest) =>
    request<AnalyzeResponse>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  fetchEntries: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return request<EntriesResponse>(`/api/entries?${qs}`);
  },

  reanalyze: (id: string) =>
    request<AnalyzeResponse>(`/api/entries/${id}/reanalyze`, { method: 'POST' }),

  sendFeedback: (body: FeedbackRequest) =>
    request<{ feedback: Feedback }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  fetchNotifications: () =>
    request<{ notifications: Notification[] }>('/api/notifications'),

  chat: (body: ChatRequest) =>
    request<ChatReply>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  loadDemo: () => request<{ count: number }>('/api/demo-seed', { method: 'POST' }),

  forget: () => request<{ deleted: boolean }>('/api/forget', { method: 'POST' }),
};
