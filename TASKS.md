# MindGuard — Development Handoff & Task List

> **Audience:** the development agent continuing this project.
> **Source:** read-only architectural + live (localhost:3000) review of the MindGuard codebase,
> mapped against the hackathon brief and the 6-Point Bulletproof Framework.
> **Rule for the reviewer that produced this:** no app code was changed; this file is the only artifact.

---

## 0. ✅ BUILD STATE — RESOLVED + v3 COMPLETE

The "RED mid-refactor" snapshot below is **historical**. The refactor is fully
landed and the tree is **GREEN**, and the v3 hardening + features are done:

- `npm run typecheck` → **PASS** (strict, exit 0)
- `npm run lint` → **PASS** (no warnings/errors)
- `npm test` → **PASS (91 tests)**
- `npm run build` → **PASS** (12 API routes + middleware)

**Completed in v2 + v3:**

| Item | Status |
| --- | --- |
| Task 0 — unbreak build | ✅ green |
| C1 identity-cookie data scoping (per-`studentId`) | ✅ |
| Trend analytics (`moodTrend`, `currentStreakDays`) via SQL GROUP BY | ✅ |
| Humane per-action rate limits **+ Redis (Upstash) distributed backend** | ✅ |
| Durable notifications (sync persist + Vercel `after()` fan-out) | ✅ |
| Conversational companion + mood-trend chart | ✅ |
| **Crisis bypass-LLM + locked safe response + Vandrevala helpline** | ✅ |
| **Prompt-injection firewall + `securityCompromiseDetected` + safe fallback** | ✅ |
| **Exam-date routing → `daysToExam` → anxiety-tapering advice** | ✅ |
| **3-day mood downtrend → durable alert + UI nudge** | ✅ |
| **Voice-to-text journaling (Web Speech API, progressive)** | ✅ |
| **Data export + right-to-erasure (`/api/export`, `/api/forget`)** | ✅ |
| **Additive `stressScore` 0–100 (no breaking renames)** | ✅ |
| LIKE wildcard escaping · disclaimer near input · LICENSE · CI workflow | ✅ |
| **Postgres + Row-Level Security schema** (`db/postgres/schema.sql`, env-gated) | ✅ |
| Multi-tenant org model · feedback few-shot reinforcement · BullMQ | 📄 roadmap (documented) |

Schema evolution was done **additively** (zero breaking changes); `urgent` is
labelled “Critical” in the UI rather than renamed in the contract.

---

## 1. ✅ ALREADY HAVE (solid — keep, do not rebuild)

- Zod `.strict()` validation on every endpoint; 16KB body cap (413); malformed→400; unknown-key→400 *(verified live)*
- Parameterized SQL only (SQLi-proof) + corrupted-row drop on read (Zero-Trust integrity)
- AI output schema-validated before persist (`AnalysisSchema.parse`) — no unvalidated LLM metrics stored
- Deterministic offline engine fallback (no API key needed) + circuit breaker / timeout / retry on Claude
- Crisis safety layer (regex) → floors to `urgent` + India helplines (Tele-MANAS, KIRAN, iCall)
- Security headers (HSTS, X-Frame DENY, nosniff, Referrer-Policy, Permissions-Policy) + nonce CSP *(verified live)*
- CSRF Origin check (cross-origin POST → 403) *(verified live)*
- Per-IP token-bucket rate limiting (429 + Retry-After) *(verified live)*
- Standard API envelope `{ ok, data | error }` + generic errors (no internal leakage)
- Feedback pipeline (helpful + rating + comment, stored)
- Async notification engine (non-blocking, persisted) + kinds (high-risk / urgent / feedback)
- Analytics (counts by category/risk/sentiment, avg mood, top triggers)
- Accessibility (landmarks, labels, `aria-sort`, icon+text badges, focus rings, reduced-motion, jest-axe clean)
- Persistent medical disclaimer (footer) + crisis banner
- 56 tests (unit / API / component / a11y) — when green

## 2. 🔧 IMPROVE (exists but weak/incomplete)

| Area | Today | Improve to |
|---|---|---|
| **Build health** 🚨 | typecheck RED, mid-refactor | Finish/propagate `studentId` + `moodTrend` refactor → green (Task 0) |
| **Auth / data scoping (C1)** | `GET /api/entries` & `/api/notifications` expose ALL students' journals + emails to anyone *(verified live)* | Finish identity-cookie scoping; reads filtered by `studentId` |
| **Rate limit** | 5 burst / ~1 token per 20s, in-memory, shared across all mutating endpoints — locks out normal use *(verified live)* | Tune limits; per-endpoint buckets; back with Redis for multi-instance |
| **Crisis routing** | LLM runs first, crisis escalates after | Bypass LLM entirely on crisis; add **Vandrevala (1860-2662-345 / 9999666555)**; lock LLM response |
| **Prompt injection** | "journal = data" system prompt + schema validation only | Add firewall + `security_compromise_detected` flag + safe fallback response |
| **Notifications** | In-process microtask, lost on serverless freeze; UI loads once | Durable queue (BullMQ) + `waitUntil`; UI polling/SSE |
| **Anomaly detection** | Single-entry sleep/study/mood scoring | Cross-entry burnout trend (moodTrend/streak in progress) |
| **Persistence** | SQLite `/tmp` (ephemeral on Vercel; no auto-seed despite README claim) | Hosted libSQL/Postgres; fix README "auto-seeds on cold start" overclaim |
| **Analytics scale** | Loads whole table into memory each cache miss | SQL `GROUP BY` over existing indexes |
| **Disclaimer** | Footer only | Persistent banner near input |
| **Tests** | `act()` warnings; no crisis-bypass / notification-delivery tests | Clean warnings; add coverage |
| **Search** | `LIKE %term%` does not escape `%`/`_` | Escape wildcards (functional, not security) |

## 3. ➕ CREATE (net-new — not present at all)

Highest judge value first:

1. **Conversational multi-turn chat** — brief's core "always-available companion"; today it is one-shot analyze only
2. **Exam-date timeline routing** — add `examDate` → compute `days_to_exam` → `>=60` vs `<=7` advice (anxiety tapering)
3. **Prompt-injection guardrail layer** (NeMo / Llama Guard-style, or the firewall prompt) with `security_compromise_detected`
4. **Mood trend over time chart** — time-series; current analytics have no time axis (partially scaffolded)
5. **3-day downtrend → automated intervention** — async alert / counselor channel
6. **Voice-to-text diary** (Web Speech API — cheap, high wow) + tone/cadence analysis
7. **Feedback → few-shot reinforcement** — loop stored 👍/👎 back into prompts
8. **Multi-tenant isolation** — org/batch model + Postgres Row-Level Security (heaviest infra)
9. **AI JSON schema migration** (breaking) — see §5
10. **Data export / delete** (right-to-erasure for sensitive data)
11. **README LICENSE + CI workflow** to enforce the gates

## 4. 🎯 Recommended execution order

1. **Unbreak the build** (Task 0 — finish/revert in-flight refactor → typecheck + tests green)
2. Crisis bypass + Vandrevala (safety, cheap, high value)
3. Injection firewall + `security_compromise_detected` + safe fallback
4. Exam-date routing + trend chart + 3-day downtrend alerts
5. Conversational chat + voice input
6. Redis rate-limit + Postgres RLS multi-tenant

## 5. New AI JSON schema = BREAKING migration (coordinate across layers)

The proposed payload differs from the current `AnalysisSchema`. Map and migrate atomically:

| Proposed field | Current equivalent | Action |
|---|---|---|
| `security_compromise_detected` | — | New (guardrail flag) |
| `asynchronous_alert_triggered` | — | New (drives notification) |
| `analytics.primary_emotion` (Anxiety/Burnout/Depressed/Motivated/Neutral/Overwhelmed) | `sentiment` + `stressCategory` | Remap. NOTE: "Depressed" conflicts with the no-clinical-diagnosis guardrail — reconcile |
| `stress_score` Int 0–100 | `confidence` 0–1 + `riskLevel` | New numeric; add `z.number().int().min(0).max(100)` + drop-on-out-of-bounds |
| `burnout_risk_level` Low/Medium/High/**Critical** | `riskLevel` low/medium/high/**urgent** | Rename `urgent`→`Critical` (touches DB, UI, sort, analytics) |
| `extracted_triggers` | `stressTriggers` | Rename |
| `user_facing_response` | `summary` / `encouragement` | Consolidate |
| controllers `target_exam`, `days_to_exam` | `examType` only | Add exam date + computed days |

Ripples through: `schemas.ts` → DB columns (`db.ts` migration) → `repository.ts` → API routes →
UI display maps (`display.ts`, components) → tests. Treat as one coordinated change, not a quick edit.

## 6. Stack notes (Node, not Python)

Current stack: **Next.js 15 (App Router) + TypeScript (strict) + Tailwind + better-sqlite3 + Zod +
@anthropic-ai/sdk (Claude)**. Translate brief tooling accordingly:

- LangChain (Python) → **LangChain.js**
- Celery + Redis → **BullMQ + Redis**
- Pydantic → **Zod** (already in use)
- Postgres RLS / multi-tenant → requires a **SQLite → Postgres migration**
- Whisper → **Web Speech API** (browser-native, zero-cost) or Whisper via API

## 7. Verification gates (must pass before any PR)

```bash
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # eslint
npm test            # vitest (unit + API + component + a11y)
```
