# Prism — Product Specification

> SDD artifact: `spec.md`
> Status: Draft

---

## 1. Problem Statement

Email is the universal business communication channel, yet it forces everyone into the same rigid format. People write differently — some prefer bullet points, others write prose; some are terse, others verbose. Recipients have no control over how they receive information. The result:

1. **Senders waste time** formatting emails for diverse audiences (your CEO wants a one-liner; your engineer wants the full context)
2. **Recipients waste time** parsing emails written in styles that don't match how they absorb information
3. **Cross-cultural friction** — tone, formality, and structure expectations vary wildly
4. **No personalization** — unlike every other digital medium (feeds, ads, recommendations), email content is static

## 2. Vision

An AI-powered email client built on top of Gmail that:

- **Decouples content from presentation**: The sender writes however they want. The system extracts **semantic invariants** (facts, requests, deadlines, sentiment) and re-renders the email in the recipient's preferred style.
- **Personalizes inbound email**: Received emails are re-rendered in the user's preferred reading format before display.
- **Learns communication styles** from existing data (Slack messages, sent emails, calendar context) to build per-contact **style profiles**.

Think of it as "content negotiation for human communication" — like HTTP `Accept` headers, but for email prose.

## 3. User Stories

### 3.1 Sender Flow

```
AS A sender
I WANT TO write an email in my natural style (bullet points, stream of consciousness, whatever)
SO THAT the system extracts the key information and delivers it formatted for each recipient's preferences
```

**Acceptance Criteria:**
- I compose in a freeform editor (plain text, markdown, voice-to-text — any input)
- Before sending, I see a preview of the "invariants" extracted (facts, action items, tone, urgency)
- I can edit/correct the invariants if the extraction missed something
- The system renders a recipient-specific version I can preview
- On send, each recipient gets a version tailored to their style profile

### 3.2 Receiver Flow

```
AS A recipient
I WANT TO read all emails in my preferred format (concise bullets, detailed prose, structured tables, etc.)
SO THAT I can absorb information faster regardless of how the sender wrote it
```

**Acceptance Criteria:**
- Incoming emails are automatically re-rendered in my chosen style
- I can toggle between "original" and "adapted" views
- I can adjust my reading preferences (verbosity, structure, formality)
- The system preserves the original email for reference/forwarding

### 3.3 Style Learning

```
AS A user
I WANT the system to learn my communication style from my Slack messages and sent emails
SO THAT it can accurately model how I write and how my contacts prefer to receive information
```

**Acceptance Criteria:**
- I authorize Slack workspace access (read-only)
- The system analyzes my messages to build my "writing style profile"
- The system analyzes messages FROM my contacts to build THEIR "reading/writing style profiles"
- Style profiles include: verbosity, formality, structure preference, emoji usage, technical depth, response time patterns
- Profiles update incrementally as new data arrives

### 3.4 Contact Style Profiles

```
AS A user
I WANT to view and manually adjust the inferred style profiles for my contacts
SO THAT I can correct mistakes or set preferences for new contacts
```

**Acceptance Criteria:**
- I see a list of contacts with their inferred style attributes
- I can override any attribute manually
- I can set a "default recipient style" for unknown contacts
- The system shows confidence scores for inferred attributes

## 4. Core Concepts

### 4.1 Semantic Invariants

The **invariant representation** is the content-negotiation layer. When composing, the system extracts:

| Invariant | Description | Example |
|-----------|-------------|---------|
| `facts` | Objective statements | "Q4 revenue was $2.3M" |
| `action_items` | Requested actions with assignees/deadlines | "Review the PR by Friday @alice" |
| `questions` | Explicit questions needing answers | "Can we ship v2 by March?" |
| `decisions` | Decisions communicated | "We're going with vendor B" |
| `context` | Background/rationale | "After evaluating 3 vendors..." |
| `sentiment` | Emotional tone/urgency | "urgent", "appreciative", "concerned" |
| `references` | Links, attachments, prior threads | "See attached spreadsheet" |
| `metadata` | Subject, participants, reply-to context | Thread position, CC list |

### 4.2 Style Profile

A **style profile** captures how a person communicates:

| Dimension | Range | Example |
|-----------|-------|---------|
| `verbosity` | terse → verbose | "bullet points only" vs "full paragraphs" |
| `formality` | casual → formal | "hey!" vs "Dear Mr. Smith," |
| `structure` | freeform → structured | Prose vs headers/bullets/tables |
| `technicality` | simple → technical | Plain English vs jargon-heavy |
| `emoji_usage` | none → frequent | Professional vs expressive |
| `greeting_style` | none → elaborate | Skip greeting vs "Hope this finds you well" |
| `signoff_style` | none → elaborate | Nothing vs "Best regards," |
| `response_length` | short → long | One-liner vs multi-paragraph |
| `preferred_format` | plain_text / markdown / html | Rendering target |

### 4.3 Transform Pipeline

```
[Compose] → [Extract Invariants] → [Apply Recipient Style] → [Render] → [Send]
[Receive] → [Extract Invariants] → [Apply User Style] → [Render] → [Display]
```

## 5. Functional Requirements

### FR-1: Gmail Integration
- Authenticate via Google OAuth 2.0
- Read inbox/folders via Gmail API
- Send emails via Gmail API
- Sync labels, threads, contacts
- Real-time push notifications via Google Cloud Pub/Sub

### FR-2: Invariant Extraction Engine
- Accept any text input (plain text, markdown, HTML email body)
- Extract structured invariants using LLM
- Support multi-language input
- Handle email threads (extract only NEW content, not quoted replies)
- Confidence scoring on extraction accuracy
- User can review/edit extracted invariants before send

### FR-3: Style Profile Engine
- Ingest Slack messages (via Slack OAuth — read-only)
- Ingest sent Gmail messages
- Build per-contact style profiles
- Incremental learning (new data refines, doesn't replace)
- Manual override capability
- Default profile for unknown contacts
- Profile export/import (portability)

### FR-4: Rendering Engine
- Take invariants + target style profile → rendered email
- Support output formats: plain text, HTML, markdown
- Preserve original for forwarding/quoting
- Handle edge cases: tables, code blocks, images
- "Personality-neutral" mode for official communications

### FR-5: Compose UI
- Freeform text input (write however you want)
- Live invariant extraction preview (sidebar)
- Per-recipient style preview tabs
- Edit invariants before send
- Attach files (passthrough to Gmail)
- Reply/forward with context

### FR-6: Inbox UI
- Dual-view: original vs adapted
- One-click toggle between views
- Style preference controls (per-user reading settings)
- Thread view with adapted messages
- Search across both original and adapted content

### FR-7: Slack Integration for Style Learning
- OAuth 2.0 with read-only scopes
- Analyze message patterns per contact
- Cross-reference Slack users with email contacts
- Background analysis (not real-time)
- Privacy: raw messages never stored, only derived style profiles

## 6. Non-Functional Requirements

### NFR-1: Privacy & Security
- Email content processed ephemerally (not stored beyond cache)
- Style profiles are statistical summaries, not raw message stores
- All data encrypted at rest (AES-256) and in transit (TLS 1.3)
- Gmail OAuth scopes minimized (no "full account access")
- Slack data used read-only, never written back
- User can delete all style profiles at any time
- GDPR/CCPA compliant data handling

### NFR-2: Performance
- Invariant extraction: < 3 seconds for typical email
- Style rendering: < 2 seconds
- Inbox sync: real-time via Pub/Sub (< 5s latency)
- Style profile generation: background (minutes to hours for initial build)

### NFR-3: Accuracy
- Invariant extraction: > 95% recall on facts/action items
- Style rendering should "feel right" — validated via user feedback loop
- Style profiles should converge after ~50 messages per contact

### NFR-4: Graceful Degradation
- If extraction fails → send original text as-is
- If style profile missing → use default/neutral style
- If Gmail API unavailable → queue and retry
- If LLM unavailable → show original email, queue adaptation

## 7. Out of Scope (v1)

- Calendar integration (meeting invites rendering)
- Multi-provider email (Outlook, Yahoo — Gmail only for v1)
- Real-time collaborative compose
- Email scheduling/snooze
- Spam filtering (rely on Gmail's)
- Attachment content analysis (PDF extraction etc.)
- Mobile app (desktop/web first)

## 8. Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Email compose time | -40% reduction | Time from open-compose to send |
| Email reading time | -30% reduction | Time spent in inbox per session |
| Style accuracy | > 4/5 user rating | "Did this sound like me?" survey |
| Extraction accuracy | > 95% recall | Manual audit of invariant extraction |
| Adoption | 80% of emails adapted | % of sent emails using the system |
| User satisfaction | NPS > 50 | Monthly survey |

## 9. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| LLM hallucination in extraction | Wrong facts communicated | Mandatory invariant review before send; confidence scoring |
| Style rendering feels "uncanny" | User distrust | Easy toggle to original; gradual introduction; user feedback loop |
| Gmail API rate limits | Service degradation | Caching, batching, exponential backoff |
| Privacy concerns (Slack data) | User churn | Clear consent flow; statistical profiles only; easy deletion |
| Latency in compose flow | User frustration | Streaming extraction; optimistic rendering; cancel-and-send-original fallback |
| Cross-referencing Slack↔Email contacts | Poor matching | Manual linking UI; fuzzy matching on name+company; confidence scores |
