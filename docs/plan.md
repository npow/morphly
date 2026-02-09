# Prism — Architecture & Implementation Plan

> SDD artifact: `plan.md`
> Status: Draft

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js)                          │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────┐ │
│  │  Compose View │  │  Inbox View  │  │  Contact Profiles UI  │ │
│  │  (freeform    │  │  (dual view: │  │  (style dimensions,   │ │
│  │   editor +    │  │   original + │  │   overrides, cross-   │ │
│  │   invariant   │  │   adapted)   │  │   platform linking)   │ │
│  │   preview)    │  │              │  │                       │ │
│  └──────┬───────┘  └──────┬───────┘  └───────────┬───────────┘ │
└─────────┼─────────────────┼───────────────────────┼─────────────┘
          │                 │                       │
          ▼                 ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Backend (Node.js)                           │
│                                                                 │
│  ┌────────────────┐  ┌──────────────────┐  ┌────────────────┐  │
│  │  Gmail Service  │  │ Invariant Engine │  │ Style Engine   │  │
│  │                 │  │                  │  │                │  │
│  │  • OAuth        │  │  • Extract       │  │  • Analyze     │  │
│  │  • Inbox sync   │  │  • Validate      │  │  • Slack ingest│  │
│  │  • Send         │  │  • Cache         │  │  • Email ingest│  │
│  │  • Pub/Sub      │  │                  │  │  • Profile CRUD│  │
│  │  • Threads      │  │                  │  │  • Matching    │  │
│  └────────┬────────┘  └────────┬─────────┘  └───────┬────────┘  │
│           │                    │                     │          │
│           ▼                    ▼                     ▼          │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                   Rendering Engine                          ││
│  │  invariants + style profile → rendered email body           ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                 │
│  ┌───────────────────┐  ┌──────────────────────────────────────┐│
│  │  SQLite (local)   │  │  LLM Client (Claude API)            ││
│  │  contacts, styles,│  │  • Extraction (Sonnet)               ││
│  │  invariant cache, │  │  • Rendering (Sonnet)                ││
│  │  render cache     │  │  • Analysis (Haiku)                  ││
│  └───────────────────┘  └──────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
          │                    │                     │
          ▼                    ▼                     ▼
    ┌──────────┐      ┌──────────────┐      ┌──────────────┐
    │ Gmail API│      │ Anthropic API│      │  Slack API   │
    │          │      │ (Claude)     │      │  (read-only) │
    └──────────┘      └──────────────┘      └──────────────┘
```

## 2. Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| **Frontend** | Next.js 15 + React 19 | Fast iteration, SSR for email rendering, rich ecosystem |
| **Styling** | Tailwind CSS + shadcn/ui | Clean defaults, fast prototyping |
| **Backend** | Node.js (same Next.js process) | API routes colocated with frontend, no separate server |
| **Database** | SQLite via `better-sqlite3` | Local-first, zero-config, fast, private |
| **LLM** | Claude API (Anthropic SDK) | Best structured output, good at style tasks |
| **Email** | Gmail API via `googleapis` | Official SDK, well-documented |
| **Slack** | Slack Web API via `@slack/web-api` | Official SDK |
| **Auth** | NextAuth.js | Google + Slack OAuth out of the box |
| **Desktop** (v2) | Tauri | Lightweight wrapper, native feel |

## 3. Project Structure

```
prism/
├── docs/                       # SDD artifacts (you are here)
│   ├── spec.md
│   ├── research.md
│   ├── data-model.md
│   ├── plan.md
│   ├── tasks.md
│   └── contracts/
├── src/
│   ├── app/                    # Next.js app router
│   │   ├── layout.tsx
│   │   ├── page.tsx            # Landing / auth gate
│   │   ├── inbox/
│   │   │   ├── page.tsx        # Inbox view
│   │   │   └── [threadId]/
│   │   │       └── page.tsx    # Thread detail view
│   │   ├── compose/
│   │   │   └── page.tsx        # Compose with invariant sidebar
│   │   ├── contacts/
│   │   │   ├── page.tsx        # Contact list + style profiles
│   │   │   └── [contactId]/
│   │   │       └── page.tsx    # Contact detail / edit profile
│   │   ├── settings/
│   │   │   └── page.tsx        # User preferences
│   │   └── api/
│   │       ├── auth/           # NextAuth routes
│   │       ├── gmail/          # Gmail proxy endpoints
│   │       ├── invariant/      # Extraction API
│   │       ├── render/         # Rendering API
│   │       ├── style/          # Style profile API
│   │       └── slack/          # Slack ingestion API
│   ├── lib/
│   │   ├── gmail/              # Gmail API client
│   │   │   ├── client.ts
│   │   │   ├── sync.ts         # Inbox sync + Pub/Sub
│   │   │   ├── send.ts
│   │   │   ├── threads.ts
│   │   │   └── parse.ts        # HTML → text, quote stripping
│   │   ├── invariant/          # Invariant extraction engine
│   │   │   ├── extract.ts
│   │   │   ├── prompts.ts
│   │   │   ├── validate.ts
│   │   │   └── thread-context.ts
│   │   ├── style/              # Style profile engine
│   │   │   ├── analyzer.ts     # Core analysis (quantitative signals)
│   │   │   ├── llm-analyzer.ts # LLM-assisted analysis (qualitative)
│   │   │   ├── slack-ingest.ts
│   │   │   ├── email-ingest.ts
│   │   │   ├── contact-matcher.ts
│   │   │   ├── defaults.ts
│   │   │   └── merge.ts
│   │   ├── render/             # Rendering engine
│   │   │   ├── render.ts
│   │   │   ├── prompts.ts
│   │   │   ├── format.ts       # HTML/plain/markdown output
│   │   │   └── preview.ts
│   │   ├── db/                 # Database layer
│   │   │   ├── schema.ts       # SQLite schema + migrations
│   │   │   ├── contacts.ts     # Contact CRUD
│   │   │   ├── profiles.ts     # StyleProfile CRUD
│   │   │   ├── invariants.ts   # Invariant cache
│   │   │   └── renders.ts      # Render cache
│   │   └── llm/                # LLM client abstraction
│   │       ├── client.ts       # Anthropic SDK wrapper
│   │       ├── models.ts       # Model selection per task
│   │       └── tokens.ts       # Token budgeting
│   ├── components/             # Shared React components
│   │   ├── email/
│   │   │   ├── EmailList.tsx
│   │   │   ├── EmailDetail.tsx
│   │   │   ├── ComposeEditor.tsx
│   │   │   └── InvariantPanel.tsx
│   │   ├── contacts/
│   │   │   ├── ContactList.tsx
│   │   │   ├── StyleProfileCard.tsx
│   │   │   └── DimensionSlider.tsx
│   │   └── ui/                 # shadcn/ui primitives
│   └── types/                  # Shared TypeScript types
│       ├── invariant.ts
│       ├── style.ts
│       ├── contact.ts
│       └── gmail.ts
├── prisma/                     # (or drizzle) — if we want ORM later
├── public/
├── package.json
├── tsconfig.json
├── next.config.ts
└── .env.local                  # API keys (never committed)
```

## 4. Component Design

### 4.1 Gmail Service

Handles all Gmail API interactions.

**Responsibilities:**
- OAuth token management (via NextAuth)
- Inbox sync: fetch message list, cache metadata locally
- Real-time updates: Pub/Sub webhook → local state update
- Send: compose raw MIME → `messages.send()`
- Thread management: group messages, handle labels

**Key decisions:**
- Pub/Sub requires a publicly reachable webhook URL. For local dev, use `ngrok` or polling fallback.
- For production, deploy a lightweight webhook receiver (Vercel serverless function or similar).
- Cache message metadata (from, to, subject, snippet, date) in SQLite. Fetch full body on demand.

### 4.2 Invariant Extraction Engine

Stateless function: `(emailBody, threadContext) → EmailInvariant`

**Design:**
- Input: plain text email body (HTML already stripped by Gmail Service)
- Uses Claude Sonnet with structured output (tool_use)
- Prompt includes the `EmailInvariant` JSON schema as tool definition
- Thread context provided as optional parameter (for reply/forward awareness)
- Results cached in SQLite keyed by `(emailId, modelVersion)`
- Streaming support for compose (live extraction as user types, debounced 500ms)

**Prompt architecture:**
```
System: You extract structured information from emails.
User: [email body] [thread context if reply]
Tool: extract_invariants(facts, actionItems, questions, decisions, context, sentiment, references)
```

### 4.3 Style Profile Engine

Builds and manages per-contact communication style profiles.

**Two analysis modes:**

1. **Quantitative** (no LLM, fast, free):
   - Sentence length, word count, emoji count, bullet frequency, greeting/signoff patterns
   - Runs locally on raw message text
   - Produces half the dimension scores

2. **Qualitative** (LLM-assisted, batched):
   - Send batches of 20 messages to Claude Haiku
   - Ask for formality, technicality, tone, structure scores
   - Produces the other half of dimension scores
   - Cost: ~$0.0002 per batch

**Merge strategy:**
- Quantitative scores: direct computation
- Qualitative scores: LLM output, averaged across batches
- Final profile: weighted average (recent messages count more)
- Manual overrides take precedence for any dimension

### 4.4 Rendering Engine

Stateless function: `(invariants, styleProfile, context) → RenderedEmail`

**Design:**
- Input: EmailInvariant + target StyleProfile + thread context
- Uses Claude Sonnet for rendering
- Prompt includes invariants (structured) and style profile (dimensions + patterns)
- Output: HTML email body + plain text fallback
- Strict constraint: "all facts/actions/questions must appear in output, no new information added"
- Cached by `(invariantId, profileHash)` — invalidated when profile changes

**Adaptation levels:**
- `full`: Complete style transformation (different structure, greeting, tone)
- `light`: Keep structure, adjust tone/formality/greeting only
- `none`: Pass through (for "official" or "personality-neutral" mode)

### 4.5 Frontend Views

**Inbox View:**
- Left panel: email list (sender, subject, adapted snippet, date)
- Right panel: email detail with toggle [Original | Adapted | Invariants]
- Thread view: chronological messages, each individually adapted
- Mark read/unread, label, archive actions

**Compose View:**
- Left panel: freeform editor (rich text or markdown)
- Right panel: invariant preview (live extraction)
- Bottom tabs: per-recipient rendered preview
- "Review & Send" step: shows invariants + rendered versions for confirmation

**Contacts View:**
- Contact list with search
- Each contact: name, email, Slack link, style dimensions (visual bars)
- Detail view: edit dimensions, link/unlink Slack identity
- "Analyze" button to trigger re-analysis from Slack/email data

## 5. Data Flow Diagrams

### 5.1 Compose & Send

```
User types email
    │
    ▼
[Debounced extraction] ──→ [Invariant Engine] ──→ sidebar preview
    │
User clicks "Review & Send"
    │
    ▼
For each recipient:
    ├── Look up Contact → StyleProfile (or default)
    ├── [Rendering Engine] → preview tab
    │
User confirms
    │
    ▼
[Gmail Service] → messages.send(rendered body)
    │
    ▼
Cache invariant + render in SQLite
```

### 5.2 Receive & Adapt

```
Gmail Pub/Sub notification (or polling)
    │
    ▼
[Gmail Service] → fetch message metadata → SQLite
    │
User opens email
    │
    ▼
[Gmail Service] → fetch full body
    │
    ▼
[Invariant Engine] → extract → cache
    │
    ▼
[Rendering Engine] → adapt to user's reading style → cache
    │
    ▼
UI shows:
    ├── [Adapted] tab (default)
    ├── [Original] tab
    └── [Invariants] tab (structured view)
```

### 5.3 Style Learning

```
User connects Slack workspace
    │
    ▼
[Slack API] → fetch conversations.list
    │
    ▼
For each channel:
    ├── conversations.history (last 90 days, paginated)
    ├── Group messages by sender
    │
    ▼
For each sender:
    ├── [Quantitative Analyzer] → half the dimensions (local, fast)
    ├── [LLM Analyzer] → other half (batched, Haiku)
    │
    ▼
[Contact Matcher] → match Slack user → Contact (by email or name)
    │
    ▼
[Merge] → combine with existing profile → save to SQLite
    │
    ▼
Profile available for rendering
```

## 6. Implementation Phases

### Phase 1: Core Pipeline (2-3 weeks)

**Goal**: Compose → extract invariants → render → send. Read inbox with invariant extraction.

1. Project scaffolding (Next.js, SQLite, Anthropic SDK)
2. Google OAuth + Gmail API client (read inbox, send)
3. Invariant extraction engine + prompts
4. Basic rendering engine + prompts
5. Inbox view (email list + detail with original/invariant toggle)
6. Compose view (editor + invariant sidebar + send)

**Deliverable**: A functional email client where you can read email with extracted invariants, compose freeform, preview invariants, and send.

### Phase 2: Style Profiles (2-3 weeks)

**Goal**: Build contact style profiles from Slack data. Render emails in recipient style.

1. Slack OAuth integration
2. Quantitative style analyzer
3. LLM-assisted style analyzer (Haiku batched)
4. Contact cross-referencing (Slack ↔ email)
5. Style profile CRUD + UI
6. Connect rendering engine to style profiles
7. Per-recipient preview in compose view

**Deliverable**: After connecting Slack, see auto-generated style profiles for contacts. Compose emails and preview per-recipient rendered versions.

### Phase 3: Adaptive Inbox (1-2 weeks)

**Goal**: Received emails rendered in user's preferred style.

1. User reading preferences (style dimensions for self)
2. Inbound adaptation (extract + render in user's style)
3. Dual-view toggle (original ↔ adapted)
4. Background prefetch for inbox emails
5. Render caching with profile-version invalidation

**Deliverable**: Open any email and see it adapted to your reading preferences. Toggle between original and adapted views.

### Phase 4: Polish (1-2 weeks)

**Goal**: Production-ready experience.

1. Sent-email analysis for style enrichment
2. Incremental style updates (new messages refine profiles)
3. Search (across original + adapted content)
4. Keyboard shortcuts (j/k navigation, e archive, r reply)
5. Error handling and graceful degradation
6. Performance optimization (streaming, prefetch, caching)
7. Dark mode, responsive layout

## 7. Open Questions

1. **Pub/Sub for local development**: Polling fallback? ngrok tunnel? Or skip real-time for v1?
   - **Recommendation**: Polling every 30s for v1. Add Pub/Sub when deploying to production.

2. **Should adapted emails be sent as rendered, or should adaptation only happen on the reader's side?**
   - **Recommendation**: Send rendered for v1 (works even if recipient doesn't use Prism).

3. **How to handle group emails (multiple recipients with different styles)?**
   - **Recommendation**: Render for the primary recipient (To:), neutral for CC.

4. **API key management**: Should user bring their own Claude API key, or do we provide a hosted service?
   - **Recommendation**: BYOK (bring your own key) for v1. Keeps it free to run, no server costs.

5. **Desktop wrapper**: Tauri for v2?
   - **Recommendation**: Yes, but only after the web app is solid. Tauri gives native menubar, keyboard shortcuts, system tray.
