# Morphly

Write once, speak everyone's language.

Morphly adapts your messages to each recipient's communication style. You write the content once — Morphly extracts the semantic core, then re-renders it for each person based on their psycholinguistic profile.

## How it works

1. **Write** a message in the compose view
2. **Add recipients** — Morphly shows their communication style profiles (radar charts)
3. **See previews** — side-by-side style-adapted renders for each recipient, updating in real-time

Under the hood:

- **Invariant extraction** — LLM extracts structured facts, action items, questions, decisions, sentiment from your message
- **Style profiling** — analyzes Slack/email history using LIWC (Analytical Thinking, Clout, Authenticity, Emotional Tone), Heylighen-Dewaele Formality, and de Vries CSI Conciseness
- **Adaptive rendering** — LLM re-renders the invariants in each recipient's style (greeting, formality, structure, tone, verbosity)

## Stack

- **Next.js 16** + React 19 + TypeScript
- **SQLite** (better-sqlite3) — local-first, no external database
- **OpenRouter** — unified LLM API (configurable model)
- **NextAuth** — Google + Slack OAuth
- **Tailwind CSS 4** + Lucide icons

## Setup

```bash
pnpm install
cp .env.local.example .env.local
# Fill in your API keys in .env.local
pnpm dev --port 4001
```

Required environment variables:

| Variable | Description |
|----------|-------------|
| `AUTH_SECRET` | NextAuth secret (`openssl rand -base64 32`) |
| `OPENROUTER_API_KEY` | OpenRouter API key for LLM calls |
| `SLACK_CLIENT_ID` | Slack app client ID |
| `SLACK_CLIENT_SECRET` | Slack app client secret |

Optional:

| Variable | Default | Description |
|----------|---------|-------------|
| `AUTH_GOOGLE_ID` | — | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | — | Google OAuth client secret |
| `OPENROUTER_MODEL` | `google/gemini-2.0-flash-001` | LLM model to use |

## Syncing style profiles

1. Go to **Settings** → connect your Slack workspace
2. Go to **Contacts** → click **Sync from Slack**
3. Morphly fetches messages, filters for style-relevant content, and runs LLM analysis to build each person's profile

## Project structure

```
src/
  app/
    (app)/          # Authenticated app routes
      compose/      # Message compose + side-by-side previews
      contacts/     # Contact list + style profile viewer
      settings/     # Account connections + preferences
    api/
      contacts/     # Contact CRUD
      invariant/    # Semantic extraction
      render/       # Style-adapted rendering
      slack/        # Slack OAuth + sync
  components/       # Shared UI components
  lib/
    db/             # SQLite database layer
    invariant/      # Extraction prompts
    render/         # Render prompts
    slack/          # Slack client + message filtering
    style/          # Style analyzer (LLM-based)
    llm.ts          # OpenRouter client
```
