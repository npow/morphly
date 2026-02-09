# Prism — Implementation Tasks

> SDD artifact: `tasks.md`
> Status: Draft

---

## Phase 1: Core Pipeline

### P1.1 Project Scaffolding
- [ ] `npx create-next-app@latest` with App Router, TypeScript, Tailwind
- [ ] Install deps: `@anthropic-ai/sdk`, `googleapis`, `better-sqlite3`, `@slack/web-api`
- [ ] Install shadcn/ui base components (button, input, card, dialog, tabs, separator)
- [ ] SQLite schema initialization (`src/lib/db/schema.ts`)
- [ ] Database migrations runner (simple version-table approach)
- [ ] Environment variables setup (`.env.local.example`)

### P1.2 Authentication
- [ ] NextAuth.js setup with Google provider
- [ ] Gmail OAuth scopes: `gmail.readonly`, `gmail.send`, `gmail.modify`
- [ ] Token storage and refresh handling
- [ ] Auth gate component (redirect to login if not authenticated)
- [ ] Session context provider

### P1.3 Gmail Service
- [ ] `src/lib/gmail/client.ts` — authenticated Gmail API client factory
- [ ] `src/lib/gmail/sync.ts` — fetch message list (metadata only), store in SQLite
- [ ] `src/lib/gmail/threads.ts` — fetch thread, group messages
- [ ] `src/lib/gmail/send.ts` — compose MIME message, call `messages.send()`
- [ ] `src/lib/gmail/parse.ts` — HTML → plain text, quoted reply stripping
- [ ] `src/app/api/gmail/inbox/route.ts` — inbox list endpoint
- [ ] `src/app/api/gmail/thread/[threadId]/route.ts` — thread detail endpoint
- [ ] `src/app/api/gmail/send/route.ts` — send endpoint
- [ ] Polling sync (30s interval for v1, Pub/Sub later)

### P1.4 Invariant Extraction Engine
- [ ] `src/lib/invariant/extract.ts` — main extraction function
- [ ] `src/lib/invariant/prompts.ts` — Claude tool_use prompt with EmailInvariant schema
- [ ] `src/lib/invariant/validate.ts` — Zod schema validation of LLM output
- [ ] `src/lib/invariant/thread-context.ts` — quoted reply stripping, thread position
- [ ] `src/lib/db/invariants.ts` — cache CRUD (insert, get by emailId, evict)
- [ ] `src/app/api/invariant/extract/route.ts` — extraction API endpoint
- [ ] `src/app/api/invariant/extract-stream/route.ts` — SSE streaming endpoint
- [ ] Unit tests: extraction with sample emails (plain text, reply, forward)
- [ ] Unit tests: quote stripping for Gmail/Outlook/generic formats

### P1.5 Basic Rendering Engine
- [ ] `src/lib/render/render.ts` — main render function (invariants + profile → email)
- [ ] `src/lib/render/prompts.ts` — style-aware rendering prompt
- [ ] `src/lib/render/format.ts` — HTML/plain text output formatting
- [ ] `src/lib/db/renders.ts` — render cache CRUD
- [ ] `src/app/api/render/route.ts` — render API endpoint
- [ ] `src/lib/render/preview.ts` — quick preview (truncated, fast)
- [ ] `src/app/api/render/preview/route.ts` — preview endpoint
- [ ] Neutral/default style profile for contacts without profiles

### P1.6 Inbox UI
- [ ] `src/components/email/EmailList.tsx` — email list with sender, subject, snippet, date
- [ ] `src/components/email/EmailDetail.tsx` — email body with [Original | Invariants] tabs
- [ ] `src/app/inbox/page.tsx` — split-pane inbox layout
- [ ] `src/app/inbox/[threadId]/page.tsx` — thread detail view
- [ ] Email list: click to select, keyboard navigation (j/k)
- [ ] Loading states, empty states
- [ ] Mark read/unread action

### P1.7 Compose UI
- [ ] `src/components/email/ComposeEditor.tsx` — freeform text editor (textarea or rich text)
- [ ] `src/components/email/InvariantPanel.tsx` — live invariant extraction sidebar
- [ ] `src/app/compose/page.tsx` — compose layout (editor + invariant panel)
- [ ] Debounced extraction (500ms after typing stops)
- [ ] To/CC/Subject fields
- [ ] Reply/Forward context (pre-populate from thread)
- [ ] "Review & Send" confirmation step
- [ ] Send action (call Gmail API, cache invariant)

## Phase 2: Style Profiles

### P2.1 Slack Integration
- [ ] NextAuth Slack provider (add to existing auth setup)
- [ ] Slack OAuth scopes: `channels:history`, `users:read`, `users:read.email`
- [ ] `src/lib/style/slack-ingest.ts` — fetch conversations, paginate, group by sender
- [ ] Rate limiting (respect Slack tier limits)
- [ ] Progress tracking for background analysis
- [ ] `src/app/api/slack/analyze/route.ts` — trigger analysis endpoint
- [ ] `src/app/api/slack/status/[jobId]/route.ts` — progress polling endpoint

### P2.2 Style Analysis Engine
- [ ] `src/lib/style/analyzer.ts` — quantitative analysis (sentence length, emoji, bullets, etc.)
- [ ] `src/lib/style/llm-analyzer.ts` — qualitative analysis via Claude Haiku (formality, tone)
- [ ] `src/lib/style/defaults.ts` — default neutral style profile
- [ ] `src/lib/style/merge.ts` — merge quantitative + qualitative + overrides
- [ ] Unit tests with sample message sets

### P2.3 Contact Management
- [ ] `src/lib/db/contacts.ts` — Contact CRUD
- [ ] `src/lib/db/profiles.ts` — StyleProfile CRUD
- [ ] `src/lib/style/contact-matcher.ts` — Slack user ↔ email contact matching
  - Match by Slack profile email → Gmail contact email
  - Fuzzy name matching fallback
  - Confidence scoring
- [ ] `src/app/api/style/contacts/route.ts` — list contacts endpoint
- [ ] `src/app/api/style/profile/[contactId]/route.ts` — get/update profile
- [ ] `src/app/api/style/contacts/match/route.ts` — trigger matching
- [ ] `src/app/api/style/contacts/link/route.ts` — manual link

### P2.4 Contacts UI
- [ ] `src/components/contacts/ContactList.tsx` — searchable contact list
- [ ] `src/components/contacts/StyleProfileCard.tsx` — visual style dimensions
- [ ] `src/components/contacts/DimensionSlider.tsx` — adjustable dimension (0-1 slider)
- [ ] `src/app/contacts/page.tsx` — contacts list view
- [ ] `src/app/contacts/[contactId]/page.tsx` — contact detail with profile editing
- [ ] Slack ↔ email linking UI
- [ ] "Analyze" button to trigger re-analysis
- [ ] Confidence indicators and data point counts

### P2.5 Per-Recipient Rendering in Compose
- [ ] Look up recipient Contact → StyleProfile on compose
- [ ] Per-recipient preview tabs in compose view
- [ ] Fall back to neutral style if no profile
- [ ] Show which style dimensions are being applied

## Phase 3: Adaptive Inbox

### P3.1 User Reading Preferences
- [ ] `src/app/settings/page.tsx` — settings view
- [ ] Reading style controls (dimension sliders for self)
- [ ] Composing preferences (auto-extract, require review, default style)
- [ ] Privacy toggles (Slack learning, email learning, data retention)
- [ ] `src/lib/db/preferences.ts` — UserPreferences CRUD

### P3.2 Inbound Adaptation
- [ ] `src/app/api/render/adapt/route.ts` — adapt inbound email endpoint
- [ ] Adapt-on-open: when user opens email, extract + render in user's style
- [ ] Add [Adapted] tab to EmailDetail (now three tabs: Original | Adapted | Invariants)
- [ ] Default to adapted view (configurable)
- [ ] Highlight changes between original and adapted (optional)

### P3.3 Background Prefetch
- [ ] `src/app/api/render/batch-adapt/route.ts` — batch adapt snippets
- [ ] Background prefetch for inbox email snippets (next 10 unread)
- [ ] Show adapted snippets in email list view
- [ ] Cache invalidation when user changes reading preferences

## Phase 4: Polish

### P4.1 Sent-Email Analysis
- [ ] `src/lib/style/email-ingest.ts` — analyze user's sent mail
- [ ] Build self-profile (how user writes)
- [ ] Analyze reply patterns → update recipient profiles
- [ ] `src/app/api/style/analyze/email/route.ts` — trigger email analysis

### P4.2 Incremental Learning
- [ ] Update profiles when new emails sent/received
- [ ] Recency-weighted dimension averaging (half-life: 30 days)

### P4.3 Search
- [ ] Full-text search across email metadata (SQLite FTS5)
- [ ] Search across adapted content
- [ ] Search UI with results highlighting

### P4.4 Keyboard Shortcuts
- [ ] j/k — navigate email list
- [ ] Enter — open email
- [ ] e — archive
- [ ] r — reply
- [ ] c — compose
- [ ] Escape — back
- [ ] Cmd+Enter — send

### P4.5 Error Handling
- [ ] Extraction failure → show original, badge "extraction unavailable"
- [ ] Rendering failure → formatted invariant list as fallback
- [ ] Gmail API failure → offline indicator, queue actions, retry on reconnect
- [ ] LLM unavailable → bypass adaptation, show original
- [ ] API key invalid → settings prompt

### P4.6 Performance
- [ ] Streaming extraction in compose (SSE → progressive invariant panel update)
- [ ] Parallel rendering for multi-recipient compose
- [ ] Prefetch next page of inbox results
- [ ] SQLite WAL mode for concurrent reads
- [ ] Debounce and throttle API calls

---

## Dependency Graph

```
P1.1 → P1.2 → P1.3 → P1.4 → P1.5 → P1.6 + P1.7
                                         │
                                         ▼
                               P2.1 → P2.2 → P2.3 → P2.4 → P2.5
                                                       │
                                                       ▼
                                             P3.1 → P3.2 → P3.3
                                                       │
                                                       ▼
                                    P4.1, P4.2, P4.3, P4.4, P4.5, P4.6 (parallel)
```
