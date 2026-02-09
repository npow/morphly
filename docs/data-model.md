# Prism — Data Model

> SDD artifact: `data-model.md`
> Status: Draft

---

## 1. Core Entities

### StyleProfile

Captures how a person communicates. Built from Slack messages, sent emails, and manual overrides.

```typescript
type StyleProfile = {
  contactId: string;                    // FK to Contact.id
  source: "inferred" | "manual" | "hybrid";
  confidence: number;                   // 0.0 - 1.0, based on data volume
  dataPoints: number;                   // Messages analyzed
  lastUpdated: string;                  // ISO 8601

  dimensions: {
    verbosity: number;                  // 0 (terse) → 1 (verbose)
    formality: number;                  // 0 (casual) → 1 (formal)
    structure: number;                  // 0 (freeform prose) → 1 (highly structured)
    technicality: number;              // 0 (plain language) → 1 (jargon-heavy)
    emojiUsage: number;                // 0 (none) → 1 (frequent)
    responseLength: number;            // 0 (one-liners) → 1 (multi-paragraph)
  };

  patterns: {
    greetingStyle: string | null;       // "Hi {name}," | "Hey!" | null (skip)
    signoffStyle: string | null;        // "Best," | "Thanks," | null
    preferredFormat: "plain" | "markdown" | "html";
    usesHeadings: boolean;
    usesBulletPoints: boolean;
    usesNumberedLists: boolean;
    usesTables: boolean;
    averageSentenceLength: number;      // words
    averageMessageLength: number;       // words
    typicalResponseTime: number | null; // minutes (null = unknown)
  };

  overrides: Partial<StyleProfile["dimensions"] & StyleProfile["patterns"]>;
};
```

### Contact

A unified contact entity that cross-references identities across platforms.

```typescript
type Contact = {
  id: string;                           // UUID
  displayName: string;

  identities: {
    email: string[];                    // Gmail addresses
    slack: Array<{
      workspaceId: string;
      userId: string;
      displayName: string;
    }>;
  };

  styleProfileId: string | null;        // FK to StyleProfile

  relationship: {
    interactionCount: number;
    lastInteraction: string;            // ISO 8601
    contexts: string[];                 // "work", "personal", "vendor", etc.
  };

  metadata: {
    company: string | null;
    role: string | null;
    timezone: string | null;
    language: string | null;
  };
};
```

### EmailInvariant

The structured intermediate representation extracted from an email body.

```typescript
type EmailInvariant = {
  id: string;                           // UUID
  sourceEmailId: string;                // Gmail message ID
  extractedAt: string;                  // ISO 8601
  modelUsed: string;                    // LLM model ID
  confidence: number;                   // Overall extraction confidence

  subject: string;                      // Extracted/cleaned subject line

  facts: Array<{
    text: string;
    confidence: number;
    category?: "metric" | "date" | "status" | "general";
  }>;

  actionItems: Array<{
    text: string;
    assignee?: string;                  // Contact ID or name
    deadline?: string;                  // ISO 8601 or natural language
    priority?: "low" | "normal" | "high" | "urgent";
    confidence: number;
  }>;

  questions: Array<{
    text: string;
    directedAt?: string;               // Contact ID or "all"
    confidence: number;
  }>;

  decisions: Array<{
    text: string;
    decidedBy?: string;
    confidence: number;
  }>;

  context: Array<{
    text: string;
    type: "background" | "rationale" | "reference" | "aside";
  }>;

  sentiment: {
    overall: "positive" | "neutral" | "negative" | "mixed";
    urgency: "none" | "low" | "medium" | "high";
    tone: string[];                     // "appreciative", "concerned", "directive", etc.
  };

  references: Array<{
    type: "link" | "attachment" | "prior_thread" | "document";
    text: string;
    url?: string;
  }>;

  threadContext?: {
    position: "initial" | "reply" | "forward";
    replyToInvariantId?: string;
    quotedContent?: string;
  };
};
```

### RenderedEmail

An email body rendered from invariants + style profile.

```typescript
type RenderedEmail = {
  id: string;                           // UUID
  invariantId: string;                  // FK to EmailInvariant
  targetContactId: string;             // FK to Contact (recipient)
  styleProfileVersion: string;         // Hash of StyleProfile at render time

  subject: string;                      // Possibly reformatted subject
  body: {
    html: string;                       // Full HTML rendering
    plainText: string;                  // Plain text fallback
  };

  metadata: {
    modelUsed: string;
    renderedAt: string;
    adaptationLevel: "full" | "light" | "none";
  };
};
```

### UserPreferences

The user's own reading and composing preferences.

```typescript
type UserPreferences = {
  userId: string;                       // Gmail address (primary key)

  reading: {
    defaultStyle: StyleProfile["dimensions"];
    showOriginalByDefault: boolean;
    autoAdapt: boolean;                 // Auto-render on open vs on-demand
    highlightChanges: boolean;          // Show diff between original and adapted
  };

  composing: {
    autoExtract: boolean;              // Live extraction while typing
    showInvariantPanel: boolean;       // Side panel visibility
    requireReviewBeforeSend: boolean;  // Force invariant review
    defaultRecipientStyle: "neutral" | "match_sender" | "custom";
    customDefaultStyle?: Partial<StyleProfile["dimensions"]>;
  };

  privacy: {
    slackLearningEnabled: boolean;
    emailLearningEnabled: boolean;
    dataRetentionDays: number;         // How long to keep cached data
  };
};
```

## 2. SQLite Schema

```sql
-- Contacts with cross-platform identities
CREATE TABLE contacts (
  id TEXT PRIMARY KEY,                  -- UUID
  display_name TEXT NOT NULL,
  interaction_count INTEGER DEFAULT 0,
  last_interaction TEXT,                -- ISO 8601
  contexts TEXT,                        -- JSON array
  company TEXT,
  role TEXT,
  timezone TEXT,
  language TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Contact identity links (email, slack, etc.)
CREATE TABLE contact_identities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,               -- "email" | "slack"
  platform_id TEXT NOT NULL,            -- email address or slack user ID
  workspace_id TEXT,                    -- slack workspace ID (null for email)
  display_name TEXT,
  UNIQUE(platform, platform_id, workspace_id)
);
CREATE INDEX idx_identities_lookup ON contact_identities(platform, platform_id);

-- Style profiles (one per contact)
CREATE TABLE style_profiles (
  contact_id TEXT PRIMARY KEY REFERENCES contacts(id) ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'inferred',  -- "inferred" | "manual" | "hybrid"
  confidence REAL NOT NULL DEFAULT 0,
  data_points INTEGER NOT NULL DEFAULT 0,

  -- Dimensions (0.0 - 1.0)
  dim_verbosity REAL,
  dim_formality REAL,
  dim_structure REAL,
  dim_technicality REAL,
  dim_emoji_usage REAL,
  dim_response_length REAL,

  -- Patterns
  greeting_style TEXT,
  signoff_style TEXT,
  preferred_format TEXT DEFAULT 'html',
  uses_headings INTEGER DEFAULT 0,
  uses_bullet_points INTEGER DEFAULT 0,
  uses_numbered_lists INTEGER DEFAULT 0,
  uses_tables INTEGER DEFAULT 0,
  avg_sentence_length REAL,
  avg_message_length REAL,
  typical_response_time REAL,          -- minutes

  -- Manual overrides (JSON blob)
  overrides TEXT,                       -- JSON

  updated_at TEXT NOT NULL
);

-- Invariant cache (extracted email content)
CREATE TABLE invariants (
  id TEXT PRIMARY KEY,                  -- UUID
  source_email_id TEXT NOT NULL UNIQUE, -- Gmail message ID
  model_used TEXT NOT NULL,
  confidence REAL NOT NULL,
  data TEXT NOT NULL,                   -- Full EmailInvariant as JSON
  extracted_at TEXT NOT NULL
);
CREATE INDEX idx_invariants_email ON invariants(source_email_id);

-- Render cache
CREATE TABLE renders (
  id TEXT PRIMARY KEY,                  -- UUID
  invariant_id TEXT NOT NULL REFERENCES invariants(id) ON DELETE CASCADE,
  target_contact_id TEXT NOT NULL REFERENCES contacts(id),
  style_profile_version TEXT NOT NULL,
  subject TEXT,
  body_html TEXT NOT NULL,
  body_plain TEXT NOT NULL,
  model_used TEXT NOT NULL,
  adaptation_level TEXT NOT NULL,
  rendered_at TEXT NOT NULL
);
CREATE INDEX idx_renders_lookup ON renders(invariant_id, target_contact_id);

-- User preferences
CREATE TABLE preferences (
  user_id TEXT PRIMARY KEY,             -- Gmail address
  data TEXT NOT NULL,                   -- Full UserPreferences as JSON
  updated_at TEXT NOT NULL
);
```

## 3. Cache Eviction Policy

| Store | Max Entries | Eviction | TTL |
|-------|-----------|----------|-----|
| Invariants | 10,000 | LRU by `extracted_at` | 30 days |
| Renders | 50,000 | LRU by `rendered_at` | 7 days |
| Style profiles | Unlimited | Never (user-managed) | — |
| Contacts | Unlimited | Never (user-managed) | — |

Eviction runs on app startup and every 24 hours.

## 4. Entity Relationships

```
Contact (1) ──── (0..1) StyleProfile
    │
    │ contact_identities (email[], slack[])
    │
Gmail Message ──── (0..1) EmailInvariant
    │
    │ per-recipient rendering
    ▼
EmailInvariant (1) ──── (N) RenderedEmail ──── (1) StyleProfile
```
