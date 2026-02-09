# Rendering Engine — API Contract

> SDD artifact: `contracts/rendering-engine.md`

---

## POST /api/render

Renders invariants into an email body formatted for a specific recipient's style.

### Request

```typescript
type RenderRequest = {
  invariantId: string;                // Cached invariant ID
  targetContactId: string;           // Recipient contact ID
  context?: {
    subject: string;
    isReply: boolean;
    threadFormality?: number;         // Avg formality of thread so far
    relationshipType?: string;        // "colleague", "manager", "client", etc.
  };
  options?: {
    model?: string;
    format?: "html" | "plain" | "markdown";  // Default: "html"
    skipCache?: boolean;
    adaptationLevel?: "full" | "light" | "none";
  };
};
```

### Response

```typescript
type RenderResponse = {
  rendered: RenderedEmail;
  cached: boolean;
  processingTimeMs: number;
};
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 200 | — | Success |
| 200 | `NO_PROFILE` | No style profile for target → renders with neutral style |
| 404 | `INVARIANT_NOT_FOUND` | Invariant ID not in cache |
| 500 | `RENDER_FAILED` | LLM failed → returns bullet-list fallback |

---

## POST /api/render/preview

Quick preview during compose. Lower quality, faster turnaround.

### Request

```typescript
type PreviewRequest = {
  invariant: EmailInvariant;          // May be partial
  targetContactId: string;
  options?: {
    maxTokens?: number;               // Default: 500
  };
};
```

### Response

```typescript
type PreviewResponse = {
  preview: string;                    // Plain text preview
  processingTimeMs: number;
};
```

---

## POST /api/render/adapt

Adapts a received email to the user's reading preferences.

### Request

```typescript
type AdaptRequest = {
  emailId: string;                    // Gmail message ID
  options?: {
    showChanges?: boolean;            // Highlight adaptations
    adaptationLevel?: "full" | "light";
  };
};
```

### Response

```typescript
type AdaptResponse = {
  invariant: EmailInvariant;
  adapted: {
    html: string;
    plainText: string;
  };
  changes?: Array<{
    type: "reworded" | "restructured" | "condensed" | "expanded";
    original: string;
    adapted: string;
  }>;
  cached: boolean;
  processingTimeMs: number;
};
```

---

## POST /api/render/batch-adapt

Batch adapt inbox email snippets for preview. Background processing.

### Request

```typescript
type BatchAdaptRequest = {
  emailIds: string[];                 // Gmail message IDs
};
```

### Response

```typescript
type BatchAdaptResponse = {
  results: Array<{
    emailId: string;
    adaptedSnippet: string;
    status: "ok" | "skipped" | "error";
  }>;
};
```
