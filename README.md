# Prism

Content negotiation for human communication.

Prism is an AI-powered email client built on Gmail that decouples **what you say** from **how it's presented**. Write emails however you want — the system extracts the semantic content (facts, action items, questions, decisions) as structured invariants, then renders each email in the recipient's preferred communication style.

For received emails, the inverse: re-render in _your_ preferred reading format, regardless of how the sender wrote it.

## How It Works

```
Compose → Extract Invariants → Apply Recipient Style → Render → Send
Receive → Extract Invariants → Apply Your Style → Render → Display
```

**Style profiles** are learned automatically from your Slack messages and sent emails. Each contact gets a profile capturing their preferred verbosity, formality, structure, and tone.

## Status

Design phase. See `docs/` for the full SDD artifacts:

- [`spec.md`](docs/spec.md) — Product specification
- [`research.md`](docs/research.md) — Technology survey & prior art
- [`data-model.md`](docs/data-model.md) — Entity schemas & SQLite schema
- [`plan.md`](docs/plan.md) — Architecture & implementation plan
- [`tasks.md`](docs/tasks.md) — Implementation checklist
- [`contracts/`](docs/contracts/) — API contracts between components

## Tech Stack

- **Frontend**: Next.js 15 + React 19 + Tailwind + shadcn/ui
- **Backend**: Node.js (Next.js API routes)
- **Database**: SQLite (local-first, private by default)
- **LLM**: Claude API (Anthropic) — extraction via Sonnet, analysis via Haiku
- **Email**: Gmail API
- **Style Learning**: Slack API (read-only)

## Privacy

- Local-first: all data stored on your machine
- No raw email content persisted — only extracted invariants (cached 30 days)
- Style profiles are numerical dimensions, not stored messages
- Slack messages processed and discarded — only statistical summaries kept
- You bring your own API keys
