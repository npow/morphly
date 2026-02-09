# Style Engine — API Contract

> SDD artifact: `contracts/style-engine.md`

---

## GET /api/style/profile/:contactId

Retrieves the style profile for a contact.

### Response

```typescript
type GetProfileResponse = {
  profile: StyleProfile | null;
  contact: Contact;
};
```

---

## PUT /api/style/profile/:contactId

Updates (overrides) style dimensions for a contact.

### Request

```typescript
type UpdateProfileRequest = {
  overrides: Partial<StyleProfile["dimensions"] & StyleProfile["patterns"]>;
};
```

### Response

```typescript
type UpdateProfileResponse = {
  profile: StyleProfile;              // Updated with overrides applied
};
```

---

## POST /api/style/analyze/slack

Triggers style analysis from Slack message history. Background job — returns immediately.

### Request

```typescript
type AnalyzeSlackRequest = {
  workspaceId: string;
  channels?: string[];                // Specific channels (default: all accessible)
  lookbackDays?: number;              // Default: 90
};
```

### Response

```typescript
type AnalyzeSlackResponse = {
  jobId: string;                      // For polling progress
  status: "started";
};
```

---

## GET /api/style/analyze/:jobId

Poll analysis job progress.

### Response

```typescript
type AnalyzeJobStatus = {
  jobId: string;
  status: "running" | "completed" | "failed";
  progress?: {
    channelsProcessed: number;
    channelsTotal: number;
    contactsFound: number;
    profilesUpdated: number;
  };
  error?: string;
};
```

---

## POST /api/style/analyze/email

Triggers style analysis from user's sent email history.

### Request

```typescript
type AnalyzeEmailRequest = {
  lookbackDays?: number;              // Default: 90
  maxMessages?: number;               // Default: 500
};
```

### Response

```typescript
type AnalyzeEmailResponse = {
  jobId: string;
  status: "started";
};
```

---

## GET /api/style/contacts

List all contacts with style profile summaries.

### Query Parameters

| Param | Type | Description |
|-------|------|-------------|
| `search` | string | Filter by name or email |
| `hasProfile` | boolean | Only contacts with style profiles |
| `limit` | number | Default 50 |
| `offset` | number | Pagination offset |

### Response

```typescript
type ContactListResponse = {
  contacts: Array<Contact & { profile: StyleProfile | null }>;
  total: number;
};
```

---

## POST /api/style/contacts/link

Manually link a Slack user to an email contact.

### Request

```typescript
type LinkContactRequest = {
  slackWorkspaceId: string;
  slackUserId: string;
  contactEmail: string;
};
```

### Response

```typescript
type LinkContactResponse = {
  contact: Contact;
};
```

---

## POST /api/style/contacts/match

Trigger automatic Slack ↔ email contact matching.

### Request

```typescript
type MatchContactsRequest = {
  slackWorkspaceId: string;
};
```

### Response

```typescript
type MatchContactsResponse = {
  matches: Array<{
    slackUserId: string;
    slackDisplayName: string;
    contactId: string;
    contactEmail: string;
    confidence: number;
    matchMethod: "email" | "name" | "manual";
  }>;
  unmatched: Array<{
    slackUserId: string;
    slackDisplayName: string;
    suggestedEmails?: string[];
  }>;
};
```
