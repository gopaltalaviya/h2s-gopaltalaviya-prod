# Architecture

MindGuard is a single Next.js (App Router) project with strict layering. Each
layer depends only on the ones below it; the domain layer is framework-free.

```
components/  ── React UI (a11y-first, no source-of-truth state)
     │  fetch (same-origin JSON, standard envelope)
     ▼
app/api/**/route.ts  ── network entry point
     │   apiHandler(...)  → try/catch → standard error envelope (lib/server/route.ts)
     │   methodGuards(...) → 405 for unsupported verbs
     │   guards: assertSameOrigin (CSRF) · requireIdentity (401) · readJsonBody (413/400)
     │           checkRateLimit (429) · zod .strict() (400)
     ▼
lib/domain/  ── PURE business logic (no framework, no I/O)
     schemas.ts          single source of truth (all types via z.infer)
     analyze-service.ts  crisis-bypass → AI-first → deterministic fallback → firewall + score
     ai-engine.ts        Claude (timeout, retry, circuit breaker, validate)
     deterministic-engine.ts + engine-content.ts   rule-based engine (logic / data split)
     chat-engine.ts      companion replies (AI + deterministic)
     crisis.ts · security-firewall.ts · scoring.ts · exam.ts · analytics.ts
     ▼
lib/server/  ── side-effecting adapters
     repository.ts   parameterized SQL only; rows re-validated on read; per-student scoped
     db.ts           SQLite (default) — Postgres+RLS schema in db/postgres/schema.sql
     identity.ts     signed httpOnly cookie (HMAC)
     rate-limit.ts + kv.ts   in-memory limiter, optional Upstash Redis backend
     cache.ts · notify.ts (durable, sync persist + `after()` fan-out)
     ▼
SQLite (./data or /tmp)   |   Postgres + Row-Level Security (when DATABASE_URL set)
```

## Principles

- **Single source of truth** — every request/result/row/response type derives from
  one zod schema (`lib/domain/schemas.ts`); no duplicate type definitions.
- **Safety is non-bypassable** — crisis detection and the injection firewall run
  deterministically, independent of (and before) any LLM call.
- **Zero Trust integrity** — DB rows are re-validated through zod on read; a
  corrupted row is skipped, never surfaced.
- **Graceful degradation (12-factor)** — Claude → deterministic engine; Redis →
  in-memory; Postgres → SQLite. Zero-config defaults are the verified path.
- **DRY routes** — `apiHandler` + `methodGuards` remove repeated boilerplate so
  each route reads as just its business logic.
