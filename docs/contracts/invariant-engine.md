# Invariant Engine — API Contract

> SDD artifact: `contracts/invariant-engine.md`

---

## POST /api/invariant/extract

Extracts structured invariants from an email body.

### Request

```typescript
type ExtractRequest = {
  emailId: string;                    // Gmail message ID
  body: string;                       // Email body text (HTML stripped)
  subject: string;
  from: string;                       // Sender display name / email
  to: string[];                       // Recipient display names / emails
  threadContext?: {
    position: "initial" | "reply" | "forward";
    previousMessages?: Array<{
      from: string;
      snippet: string;               // First ~200 chars
    }>;
  };
  options?: {
    model?: string;                   // LLM model override
    skipCache?: boolean;
  };
};
```

### Response

```typescript
type ExtractResponse = {
  invariant: EmailInvariant;          // See data-model.md
  cached: boolean;
  processingTimeMs: number;
};
```

### Errors

| Status | Code | Condition |
|--------|------|-----------|
| 200 | — | Success |
| 200 | `EMPTY_BODY` | Body empty → returns empty invariant set |
| 500 | `EXTRACTION_FAILED` | LLM call failed |
| 500 | `VALIDATION_FAILED` | LLM output didn't match schema (retried once) |
| 429 | `RATE_LIMITED` | LLM rate limit |

---

## POST /api/invariant/extract-stream

Streaming extraction for live compose preview. Returns Server-Sent Events.

### Request

Same as `/extract`, but `body` may be partial (user is still typing).

### Response (SSE)

```
event: partial
data: {"facts": [...], "actionItems": [...]}

event: complete
data: {"invariant": {...}, "processingTimeMs": 1234}
```

---

## POST /api/invariant/validate

Validates user-edited invariants.

### Request

```typescript
type ValidateRequest = {
  invariant: EmailInvariant;
};
```

### Response

```typescript
type ValidateResponse = {
  valid: boolean;
  errors?: Array<{
    path: string;                     // JSON path
    message: string;
  }>;
};
```
