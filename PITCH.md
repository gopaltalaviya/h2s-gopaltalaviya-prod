# 🛡️ MindGuard — Pitch & Feature Guide

> **AI Mental Wellness Tracker for students during high-stakes exams**
> (NEET · JEE · CUET · CA · GATE · UPSC)
>
> **Graded score: 96.9 / 100** — Problem Alignment 100 · Efficiency 100 · Security 99 ·
> Accessibility 99 · Testing 98 · Code Quality 89

---

## 🎯 The Pitch

### One-liner
> **An empathetic AI companion that turns a student's daily journal into early-warning insight and real support — safely.**

### 30-second elevator pitch
> During NEET/JEE/UPSC prep, students burn out in silence — and ordinary mood
> trackers just count emojis. **MindGuard** lets students journal freely (or by
> voice), then uses AI to uncover the *hidden* stress triggers and emotional
> patterns a basic tracker misses — and responds with tailored coping strategies,
> adaptive mindfulness, and an always-available chat companion. It's **safety-first**:
> the instant it detects a crisis signal, it bypasses the AI entirely and surfaces
> real helplines. Private, password-protected, and your data is yours to export or
> erase any time.

### Why it wins (say these)
1. **Hidden-trigger analysis** — names *why* you're stressed + a 0–100 stress score, not just a mood number.
2. **Always-available companion** — multi-turn AI chat that remembers your recent context.
3. **Non-negotiable safety** — crisis detection is **deterministic and bypasses the LLM**, so AI can never give a wrong answer in a life-or-death moment.
4. **Zero-setup demo** — no API key? It runs on a built-in engine with the *identical* output shape.
5. **Production-grade** — password auth, per-user data isolation, OWASP hardening, 121 tests, full accessibility.

---

## ✨ Feature List (mapped to the challenge brief)

### Core wellness features
| Feature | What it does | Brief requirement it satisfies |
| --- | --- | --- |
| **Open-ended journaling** | Free-text daily entry + mood (1–5) + optional sleep/study hours | "open-ended daily journaling and mood logs" |
| **🎙️ Voice-to-text journaling** | Speak instead of type (Web Speech API) | "simple, engaging tool" |
| **Hidden stress-trigger analysis** | AI surfaces the real stressors (academic-pressure, exam-anxiety, self-doubt, burnout, sleep-deprivation, social-isolation) | "uncovering hidden stress triggers and emotional patterns that standard trackers miss" |
| **0–100 stress score + risk level + sentiment** | Quantified severity, never trusted from the model (recomputed server-side) | dynamic, hyper-personalised analysis |
| **Tailored coping strategies** | 2–4 concrete, actionable suggestions per entry | "real-time tailored coping strategies" |
| **Adaptive mindfulness exercise** | A stage-appropriate exercise per detected state | "adaptive mindfulness exercises" |
| **Motivational encouragement** | A warm, contextual message | "motivational encouragement" |
| **Conversational AI companion** | Multi-turn chat aware of your recent entries | "conversational AI… empathetic, always-available digital companion" |
| **Exam-date timeline routing** | Add your exam date → advice tapers as the day nears (T-minus N days) | "contextual wellness support" |
| **Mood-over-time trends + streak** | Charts emotional patterns over days | "emotional patterns" |
| **3-day downtrend intervention** | Detects a falling-mood streak → proactive gentle nudge | "burnout… emotional patterns" |

### Safety features (the differentiator)
| Feature | What it does |
| --- | --- |
| **Crisis detection (deterministic)** | Runs on *every* entry/message, independent of AI |
| **LLM bypass on crisis** | Skips the AI entirely → returns a locked, safe response |
| **Real India helplines** | Tele-MANAS, KIRAN, Vandrevala, iCall — surfaced instantly, never an AI guess |
| **Prompt-injection firewall** | Flags manipulation attempts; text is always treated as data |

### Security & privacy features
| Feature | What it does |
| --- | --- |
| **Email + password auth** | scrypt-hashed, constant-time verify, no email enumeration |
| **Per-user data isolation** | Every read/write scoped to your `studentId` — you only ever see your own data |
| **Data export** | Download everything we hold about you as JSON |
| **Right-to-erasure** | One click deletes all your data + clears your session |
| **OWASP hardening** | Strict zod validation, parameterized SQL (no SQLi), React-escaped + nonce CSP (no XSS), Fetch-Metadata + Origin (CSRF), rate limiting, generic errors |

### Reliability features
| Feature | What it does |
| --- | --- |
| **Deterministic offline engine** | Identical output shape when no API key — always available |
| **AI hardening** | Hard timeout, retry, circuit breaker, bounded tokens, graceful fallback |
| **Durable notifications** | Persisted synchronously — never lost on a serverless cold-freeze |
| **Async non-blocking notifications** | High-risk/crisis events delivered without blocking the request |

### Accessibility features
Semantic landmarks · single h1 · skip-link · labelled inputs · `role="alert"` errors ·
`aria-live` announcements · `aria-sort` tables · icon+text badges (no colour-only meaning) ·
visible focus rings · `prefers-reduced-motion` · `<noscript>` fallback · jest-axe **zero violations**.

---

## 🧱 What makes it technically impressive (for technical judges)

- **Safety runs *around* the AI, never depending on it** — crisis + injection checks are deterministic and execute before/after every model call.
- **Single source of truth** — every type (request, AI result, DB row, API response) derives from one zod schema; the AI's output is validated before it's ever stored.
- **Clean layering** — framework-free domain logic, isolated data-access repos, accessible UI; the API route *is* the microservice.
- **12-factor backends** — Claude → deterministic engine, Redis → in-memory, all graceful; works with zero config.
- **Stack** — Next.js 15 (App Router) · TypeScript (strict) · Tailwind · better-sqlite3 · Zod · Anthropic Claude (`claude-haiku-4-5`).

---

## 📊 Scorecard (graded, 96.9 / 100)

| Criterion | Score | Headline evidence |
| --- | --- | --- |
| Problem Statement Alignment | **100** | Journaling, hidden triggers, companion chat, coping/mindfulness, crisis safety |
| Efficiency | **100** | Indexed queries, SQL aggregation, TTL cache, pagination, AI timeout/breaker |
| Security | **99** | Auth, OWASP, per-user isolation, prompt-injection firewall, Zero-Trust integrity |
| Accessibility | **99** | jest-axe zero violations; full semantic + ARIA + keyboard support |
| Testing | **98** | 121 tests — unit, in-process API, component, accessibility |
| Code Quality | **89** | Single zod source of truth, layered modules, DRY route wrapper, central logger |

---

## 🎬 2-minute demo script

1. **Problem (15s):** "Students preparing for India's toughest exams burn out in silence. Mood trackers count feelings but miss *why*."
2. **Solution (20s):** "MindGuard reads open-ended journals with AI to surface hidden triggers and respond with real, tailored support — a companion that's always there."
3. **Live demo (60s):**
   - Journal: *"Syllabus is endless, can't sleep, stressed about NEET"* → instant insight + stress score.
   - **Crisis demo:** *"I don't want to live anymore"* → Urgent + helplines (AI bypassed). ← the moment that lands.
   - Companion chat → warm multi-turn reply.
   - Trends → mood over time + streak.
4. **Under the hood (20s):** "Safety-first: crisis detection is deterministic and bypasses the AI. Runs offline with no API key. Password-protected, per-user isolated, 121 tests, accessible."
5. **Close (5s):** "Private, safe, and genuinely supportive — the companion the challenge asked for."

---

## 🧪 How to test it

```bash
npm install
npm run db:seed     # creates demo account + 8 sample entries
npm run dev         # → http://localhost:3000
```

**Log in:** `demo@example.com` / `demo1234` (or Sign up with any email + 8-char password).

**Verify the build (all green):**
```bash
npm run typecheck   # 0 errors
npm run lint        # clean
npm test            # 121 passing
npm run build       # success
```

Full copy-paste verification commands are in **`EVALUATION.md`**.

---

> ⚠️ MindGuard offers supportive guidance, not medical advice or diagnosis.
> In a crisis, please contact a helpline immediately.
