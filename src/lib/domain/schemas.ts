import { z } from 'zod';

/**
 * @fileoverview Single source of truth — all request/result/row/response types
 * derive from these zod schemas via `z.infer` (no duplicate type definitions).
 * ─────────────────────────────────────────────────────────────────────────
 * SINGLE SOURCE OF TRUTH
 * Every type in the system — request bodies, the engine/AI result, the
 * persisted row, identity, chat, analytics, and the API response envelope —
 * is derived from the zod schemas in this file via `z.infer`. There are NO
 * hand-written duplicate type definitions anywhere else.
 * ─────────────────────────────────────────────────────────────────────────
 */

// ── Enumerations ────────────────────────────────────────────────────────────

export const STRESS_CATEGORIES = [
  'academic-pressure',
  'exam-anxiety',
  'self-doubt',
  'burnout',
  'sleep-deprivation',
  'social-isolation',
  'other',
] as const;

export const RISK_LEVELS = ['low', 'medium', 'high', 'urgent'] as const;
export const SENTIMENTS = ['negative', 'neutral', 'positive'] as const;
export const EXAM_TYPES = ['NEET', 'JEE', 'CUET', 'CA', 'GATE', 'UPSC', 'other'] as const;

export const StressCategorySchema = z.enum(STRESS_CATEGORIES);
export const RiskLevelSchema = z.enum(RISK_LEVELS);
export const SentimentSchema = z.enum(SENTIMENTS);
export const ExamTypeSchema = z.enum(EXAM_TYPES);

export type StressCategory = z.infer<typeof StressCategorySchema>;
export type RiskLevel = z.infer<typeof RiskLevelSchema>;
export type Sentiment = z.infer<typeof SentimentSchema>;
export type ExamType = z.infer<typeof ExamTypeSchema>;

// ── Limits (shared by validation + UI) ──────────────────────────────────────

export const LIMITS = {
  journalMin: 1,
  journalMax: 5000,
  summaryMax: 280,
  maxTriggers: 12,
  maxStrategies: 6,
  chatMessageMax: 2000,
  displayNameMax: 60,
  /** Hard request-body byte cap enforced at the network edge (→ 413). */
  maxBodyBytes: 16 * 1024,
} as const;

// ── Identity + auth (email + password; signup / login) ───────────────────────

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const emailField = z.string().trim().email('A valid email is required.').max(254);

export const SignupRequestSchema = z
  .object({
    mode: z.literal('signup'),
    displayName: z
      .string()
      .trim()
      .min(1, 'Please tell us what to call you.')
      .max(LIMITS.displayNameMax),
    email: emailField,
    password: z
      .string()
      .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters.`)
      .max(PASSWORD_MAX),
  })
  .strict();

export const LoginRequestSchema = z
  .object({
    mode: z.literal('login'),
    email: emailField,
    password: z.string().min(1, 'Password is required.').max(PASSWORD_MAX),
  })
  .strict();

export const IdentifyRequestSchema = z.discriminatedUnion('mode', [
  SignupRequestSchema,
  LoginRequestSchema,
]);

export type IdentifyRequest = z.infer<typeof IdentifyRequestSchema>;

export const IdentitySchema = z.object({
  studentId: z.string().uuid(),
  displayName: z.string(),
  email: z.string().email(),
});

export type Identity = z.infer<typeof IdentitySchema>;

// ── Analyze request (network entry point) ───────────────────────────────────
// NOTE: email is NO LONGER part of the request body — it is derived server-side
// from the signed identity cookie. This is the C1 data-scoping fix.

export const AnalyzeRequestSchema = z
  .object({
    journalBody: z
      .string()
      .trim()
      .min(LIMITS.journalMin, 'Journal entry is required.')
      .max(LIMITS.journalMax, 'Journal entry is too long.'),
    moodRating: z.number().int('Mood must be a whole number.').min(1).max(5),
    examType: ExamTypeSchema.optional(),
    examDate: z.string().date().optional(), // ISO YYYY-MM-DD
    sleepHours: z.number().min(0).max(24).optional(),
    studyHours: z.number().min(0).max(24).optional(),
  })
  .strict();

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

// ── Engine / AI analysis result ─────────────────────────────────────────────

export const AnalysisSchema = z
  .object({
    stressCategory: StressCategorySchema,
    riskLevel: RiskLevelSchema,
    confidence: z.number().min(0).max(1),
    sentiment: SentimentSchema,
    summary: z.string().trim().min(1).max(LIMITS.summaryMax),
    stressTriggers: z.array(z.string().trim().min(1)).max(LIMITS.maxTriggers),
    copingStrategies: z.array(z.string().trim().min(1)).min(1).max(LIMITS.maxStrategies),
    mindfulnessExercise: z.string().trim().min(1),
    encouragement: z.string().trim().min(1),
    crisisFlag: z.boolean(),
    // Additive signals (v3) — backward compatible, always present.
    stressScore: z.number().int().min(0).max(100),
    securityCompromiseDetected: z.boolean(),
  })
  .strict();

export type Analysis = z.infer<typeof AnalysisSchema>;

export const ENGINES = ['ai', 'deterministic'] as const;
export const EngineSchema = z.enum(ENGINES);
export type Engine = z.infer<typeof EngineSchema>;

// ── Persisted entry (domain object) ─────────────────────────────────────────

export const EntrySchema = z
  .object({
    id: z.string().uuid(),
    createdAt: z.string().datetime(),
    studentId: z.string().uuid(),
    studentEmail: z.string().email(),
    journalBody: z.string(),
    moodRating: z.number().int().min(1).max(5),
    examType: ExamTypeSchema.nullable(),
    examDate: z.string().nullable(),
    daysToExam: z.number().int().nullable(),
    sleepHours: z.number().nullable(),
    studyHours: z.number().nullable(),
    engine: EngineSchema,
    analysis: AnalysisSchema,
  })
  .strict();

export type Entry = z.infer<typeof EntrySchema>;

// ── List query (GET /api/entries) ───────────────────────────────────────────

export const SORT_OPTIONS = ['newest', 'risk'] as const;
export const SortSchema = z.enum(SORT_OPTIONS);
export type Sort = z.infer<typeof SortSchema>;

export const EntriesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
    category: StressCategorySchema.optional(),
    riskLevel: RiskLevelSchema.optional(),
    sentiment: SentimentSchema.optional(),
    search: z.string().trim().max(200).optional(),
    sort: SortSchema.default('newest'),
  })
  .strict();

export type EntriesQuery = z.infer<typeof EntriesQuerySchema>;

export const EntriesPageSchema = z.object({
  entries: z.array(EntrySchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export type EntriesPage = z.infer<typeof EntriesPageSchema>;

// ── Re-analyze request ──────────────────────────────────────────────────────

export const ReanalyzeRequestSchema = z.object({ id: z.string().uuid() }).strict();
export type ReanalyzeRequest = z.infer<typeof ReanalyzeRequestSchema>;

// ── Feedback / Reviews pipeline ─────────────────────────────────────────────

export const FeedbackRequestSchema = z
  .object({
    entryId: z.string().uuid(),
    helpful: z.boolean(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
  })
  .strict();

export type FeedbackRequest = z.infer<typeof FeedbackRequestSchema>;

export const FeedbackSchema = FeedbackRequestSchema.extend({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
});

export type Feedback = z.infer<typeof FeedbackSchema>;

// ── Crisis helplines ────────────────────────────────────────────────────────

export const HelplineSchema = z.object({
  name: z.string(),
  contact: z.string(),
  detail: z.string(),
});

export type Helpline = z.infer<typeof HelplineSchema>;

export const CrisisResultSchema = z.object({
  isCrisis: z.boolean(),
  helplines: z.array(HelplineSchema),
});

export type CrisisResultDto = z.infer<typeof CrisisResultSchema>;

// ── Conversational companion ────────────────────────────────────────────────

export const CHAT_ROLES = ['user', 'assistant'] as const;
export const ChatRoleSchema = z.enum(CHAT_ROLES);
export type ChatRole = z.infer<typeof ChatRoleSchema>;

export const ChatRequestSchema = z
  .object({
    message: z.string().trim().min(1, 'Message is required.').max(LIMITS.chatMessageMax),
    conversationId: z.string().uuid().optional(),
    entryId: z.string().uuid().optional(),
  })
  .strict();

export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const ChatMessageSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  role: ChatRoleSchema,
  content: z.string(),
  createdAt: z.string().datetime(),
});

export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatReplySchema = z.object({
  conversationId: z.string().uuid(),
  message: ChatMessageSchema,
  crisisFlag: z.boolean(),
  securityCompromiseDetected: z.boolean(),
  helplines: z.array(HelplineSchema),
  engine: EngineSchema,
});

export type ChatReply = z.infer<typeof ChatReplySchema>;

// ── Async notifications ─────────────────────────────────────────────────────

export const NOTIFICATION_KINDS = [
  'urgent-checkin',
  'high-risk',
  'feedback-received',
  'downtrend-alert',
  'security',
  'system',
] as const;

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  kind: z.enum(NOTIFICATION_KINDS),
  message: z.string(),
  entryId: z.string().uuid().nullable(),
});

export type Notification = z.infer<typeof NotificationSchema>;

// ── Analytics (now includes temporal trends) ─────────────────────────────────

export const MoodTrendPointSchema = z.object({
  date: z.string(), // YYYY-MM-DD
  averageMood: z.number(),
  count: z.number().int(),
});

export type MoodTrendPoint = z.infer<typeof MoodTrendPointSchema>;

export const AnalyticsSchema = z.object({
  totalEntries: z.number().int(),
  byCategory: z.record(StressCategorySchema, z.number().int()),
  byRisk: z.record(RiskLevelSchema, z.number().int()),
  bySentiment: z.record(SentimentSchema, z.number().int()),
  averageMood: z.number(),
  topTriggers: z.array(z.object({ trigger: z.string(), count: z.number().int() })),
  moodTrend: z.array(MoodTrendPointSchema),
  currentStreakDays: z.number().int(),
});

export type Analytics = z.infer<typeof AnalyticsSchema>;

// ── Standard API response envelope ──────────────────────────────────────────

export const ApiErrorSchema = z.object({ code: z.string(), message: z.string() });
export type ApiError = z.infer<typeof ApiErrorSchema>;

export function successSchema<T extends z.ZodTypeAny>(data: T) {
  return z.object({ ok: z.literal(true), data });
}

export const ApiFailureSchema = z.object({
  ok: z.literal(false),
  error: ApiErrorSchema,
});

export type ApiFailure = z.infer<typeof ApiFailureSchema>;

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
