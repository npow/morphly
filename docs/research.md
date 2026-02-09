# Prism — Research Notes

> SDD artifact: `research.md`
> Status: Complete

---

## 1. Prior Art & Competitive Landscape

### Email Clients with AI

| Product | What it does | What's missing |
|---------|-------------|----------------|
| **Superhuman** | Speed-focused, AI triage, "tone" suggestions | No per-recipient style adaptation. Tone is a dropdown, not learned. |
| **Shortwave** | AI summaries, auto-labels, search | Summarizes but doesn't re-render. No style learning. |
| **Spark** | Smart inbox, AI compose | Template-based writing, not style-adaptive. |
| **Google Gemini in Gmail** | Summarize, draft replies | Generic drafts. No cross-platform style learning. No invariant layer. |
| **Hey** | Opinionated inbox UX (screener, feed, paper trail) | No AI adaptation. Different philosophy (inbox workflow, not content). |

### Style Transfer / Communication AI

| Product | What it does | What's missing |
|---------|-------------|----------------|
| **Grammarly** | Tone detection/adjustment | Single-direction (writer only). No per-recipient profiles. |
| **Crystal Knows** | DISC personality profiles from LinkedIn | Read-only profiles. No rendering. No email integration. |
| **Lavender** | Email coaching for sales outreach | Scoring-based, not rendering. Sales-focused, not general. |
| **Wordtune** | Rewrite sentences in different tones | Sentence-level, not email-level. No contact profiles. |

### What's Novel in Prism

1. **Bidirectional**: Both sender and receiver get personalized views
2. **Invariant extraction**: Structured intermediate representation, not just paraphrasing
3. **Cross-platform style learning**: Slack + Email data for richer profiles
4. **Per-contact rendering**: Not "make it professional" but "write it like Bob prefers to read"
5. **Preservation of semantics**: Invariants guarantee no information loss in translation

---

## 2. Technology Survey

### Gmail API

**Authentication**: Google OAuth 2.0 with these scopes:
- `gmail.readonly` — Read inbox, threads, labels
- `gmail.send` — Send emails
- `gmail.modify` — Modify labels, mark read/unread
- `gmail.compose` — Create drafts

**Key Endpoints**:
- `users.messages.list` / `.get` — Fetch messages
- `users.messages.send` — Send email
- `users.threads.list` / `.get` — Thread management
- `users.labels.list` — Label management
- `users.watch` — Pub/Sub push notifications

**Rate Limits**: 250 quota units/second per user. Most reads = 5 units, sends = 100 units.

**Push Notifications**: Google Cloud Pub/Sub. The app calls `users.watch()` to register, then receives push notifications on new messages. Must renew every 7 days.

**Client Libraries**: `googleapis` npm package (official), or `@google-cloud/local-auth` for local OAuth.

### Slack API

**Authentication**: Slack OAuth 2.0 with these scopes (bot token):
- `channels:history` — Read public channel messages
- `groups:history` — Read private channel messages
- `im:history` — Read DM messages
- `users:read` — Read user profiles (display name, email)
- `users:read.email` — Read user email addresses (for cross-referencing)

**Key Endpoints**:
- `conversations.history` — Fetch messages from a channel
- `conversations.list` — List accessible channels
- `users.list` — List workspace users
- `users.info` — Get user profile

**Rate Limits**: Tier 3 (50 requests/minute) for most history endpoints. Tier 2 (20/min) for users.list.

**Pagination**: Cursor-based. Fetch 200 messages at a time max.

### LLM APIs (Claude)

**For Invariant Extraction** (structured output):
- Model: Claude Sonnet — good accuracy, reasonable cost
- Use tool_use / JSON mode for structured extraction
- ~800 tokens per email (500 input + 300 output)
- Cost: ~$0.003 per extraction

**For Style Rendering** (creative with constraints):
- Model: Claude Sonnet — needs to follow style profile faithfully
- ~900 tokens per rendering (400 input + 500 output)
- Cost: ~$0.003 per rendering

**For Style Analysis** (bulk, cost-sensitive):
- Model: Claude Haiku — analyzing hundreds of messages per contact
- Batch analysis: send 10-20 messages at once, get aggregate style scores
- Cost: ~$0.0002 per batch of 20 messages

**Total cost per email**: ~$0.006 (extraction + rendering). At 100 emails/day = ~$0.60/day.

### Frontend Technology Options

| Option | Pros | Cons |
|--------|------|------|
| **Next.js web app** | Cross-platform, easy deploy, rich ecosystem | Not native feel, requires hosting |
| **Electron** | Desktop app, full Node.js access, offline capable | Heavy bundle (~150MB), Chromium overhead |
| **Tauri** | Lightweight desktop (~10MB), Rust backend, web frontend | Smaller ecosystem, less mature |
| **Swift macOS** | Native performance, system integration | macOS only, slower iteration |

**Recommendation**: **Next.js** for v1 (fastest to ship, cross-platform), with optional **Tauri** wrapper for desktop experience later. Keep the core engines (invariant, style, render) as a standalone TypeScript library that any frontend can consume.

### Data Storage Options

| Option | Pros | Cons |
|--------|------|------|
| **SQLite (local)** | Fast, zero-config, portable, great for structured queries | Single-machine, no built-in sync |
| **File-based JSON** | Simplest, easy backup, human-readable | Slow for large datasets, no queries |
| **Supabase/Postgres** | Cloud-native, real-time sync, auth built-in | Requires hosting, privacy concerns |
| **PGlite (WASM Postgres)** | Postgres in the browser/Node, no server | Experimental, limited ecosystem |

**Recommendation**: **SQLite** via `better-sqlite3` (Node) or `sql.js` (browser). Style profiles, contacts, and invariant cache all benefit from indexed queries. Local-first means privacy by default. Can add optional cloud sync later.

---

## 3. Email Parsing Challenges

### Quoted Reply Detection

Emails contain quoted previous messages in inconsistent formats:
- `> quoted text` (some clients)
- `On Mon, Jan 5, 2026 at 3:00 PM, Alice wrote:` (Gmail)
- `From: Alice\nSent: Monday...` (Outlook)
- `-------- Original Message --------` (various)
- Inline quoting (no markers, just indented)

**Strategy**: Use a combination of:
1. Regex patterns for common quote markers
2. Gmail API's `payload.parts` which separates the new content in multipart messages
3. LLM as fallback — ask it to identify the new content vs quoted content

### HTML Email Parsing

Most emails are HTML. Need to:
1. Strip HTML to get plain text for LLM processing
2. Preserve structure (tables, lists) semantically
3. Handle inline images, embedded CSS, dark mode variants
4. Deal with tracking pixels, email client quirks

**Libraries**: `html-to-text` (npm) for stripping, `juice` for CSS inlining, `DOMPurify` for sanitization.

### Thread Reconstruction

Gmail threads can be messy:
- Subject changes mid-thread
- Forwarded messages create new threads
- BCC recipients see partial threads
- Some clients break threading (bad Message-ID/In-Reply-To)

**Strategy**: Trust Gmail's `threadId` grouping. Display in chronological order. Extract invariants only from the latest message in compose/reply context.

---

## 4. Style Analysis Methodology

### Quantitative Signals (Computed Directly)

These don't need an LLM:

| Signal | How to compute |
|--------|---------------|
| Average sentence length | Split on `.!?`, count words |
| Average email/message length | Word count |
| Emoji frequency | Count emoji Unicode codepoints / total chars |
| Bullet point usage | Count lines starting with `- `, `* `, `• `, `1.` |
| Heading usage | Count lines starting with `#` or ALL CAPS short lines |
| Greeting presence | Regex for "Hi", "Hey", "Dear", "Hello" at start |
| Signoff presence | Regex for "Best", "Thanks", "Regards", "Cheers" near end |
| Question frequency | Count `?` per message |
| Response time | Timestamp delta between received and replied |

### Qualitative Signals (LLM-Assisted)

For dimensions that need semantic understanding:

| Signal | How to compute |
|--------|---------------|
| Formality | LLM rates a batch of messages 0-1 on formality scale |
| Technicality | LLM rates use of jargon, acronyms, domain terms |
| Tone | LLM classifies: warm, neutral, direct, diplomatic, etc. |
| Structure preference | LLM rates: freeform prose vs organized with sections |

### Profile Convergence

Based on NLP research, style profiles stabilize after ~50 messages per contact. We should:
- Show confidence score based on message count
- Mark profiles as "preliminary" under 20 messages
- Mark as "stable" above 50
- Weight recent messages more (exponential decay, half-life ~30 days)

---

## 5. Privacy Architecture

### Threat Model

| Threat | Mitigation |
|--------|------------|
| LLM provider sees email content | Use API (not web UI), data not used for training per API ToS |
| Style profiles reveal personal info | Profiles are numerical dimensions, not content. No PII stored. |
| Slack messages stored permanently | Never store raw messages. Process → extract stats → discard. |
| Gmail credentials compromised | OAuth tokens with minimal scopes. Stored in OS keychain. |
| Local database compromised | SQLite with application-level encryption (SQLCipher). |

### Data Lifecycle

```
Raw email body → LLM extraction → EmailInvariant (cached 30 days) → discard body
Slack messages → batch analysis → StyleProfile (numerical scores) → discard messages
Gmail sent mail → batch analysis → StyleProfile update → discard bodies
```

No raw message content is persisted beyond the processing window.

---

## 6. Architecture Tradeoffs

### Local-First vs Cloud

**Decision: Local-first.**

Reasons:
- Email content is sensitive — users won't want it on our servers
- LLM API calls are the only external dependency (user provides API key)
- SQLite handles the data volumes easily (thousands of contacts, not millions)
- No recurring server cost for us or the user
- Sync between devices can be added later via encrypted cloud backup

### Single-Email vs Batch Rendering

**Decision: On-demand with background prefetch.**

- When user opens an email → extract + render on the fly (< 3s)
- Background worker prefetches the next 10 unread emails
- Compose rendering is streaming (live preview as invariants update)

### Style Profiles: Per-Contact vs Per-Context

**Decision: Per-contact for v1.**

- A person's style with their CEO vs their team is different, but modeling per-context requires relationship graph data we don't have in v1
- Per-contact is a strong baseline — covers 80% of the value
- v2 can add context-aware profiles using email labels/groups as context signals
