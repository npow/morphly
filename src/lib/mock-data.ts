import type {
  GmailMessage,
  GmailThread,
  Contact,
  StyleProfile,
  EmailInvariant,
} from "@/types"

// ---------------------------------------------------------------------------
// Mock Messages — realistic work emails
// ---------------------------------------------------------------------------

export const MOCK_MESSAGES: GmailMessage[] = [
  {
    id: "msg-001",
    threadId: "thread-001",
    labelIds: ["INBOX", "UNREAD"],
    from: "Alice Example <alice@example-corp.com>",
    to: ["me@example.com"],
    cc: ["team@example-corp.com"],
    subject: "Q4 Revenue Report - Final Numbers",
    snippet:
      "Hi team, I've finalized the Q4 revenue numbers. We closed at $4.2M, which is 12% above target...",
    body: `Hi team,

I've finalized the Q4 revenue numbers and wanted to share before the board meeting on Thursday.

Key highlights:
- Total revenue: $4.2M (12% above target)
- New ARR: $1.8M from 14 new enterprise accounts
- Churn rate: 2.1% (down from 3.4% in Q3)
- NRR: 118%

The biggest contributor was the partnership with Apex Corp, which alone brought in $620K. I've attached the full breakdown in the spreadsheet.

A few things to note for the board deck:
1. We should highlight the churn improvement — it's our best quarter ever
2. The Apex deal pipeline has 3 more accounts in late stage
3. APAC expansion contributed 22% of new revenue

Can everyone review by Wednesday EOD? I need to incorporate feedback before sending to the board.

Best regards,
Alice`,
    date: "2026-02-09T09:15:00Z",
    isRead: false,
  },
  {
    id: "msg-002",
    threadId: "thread-002",
    labelIds: ["INBOX", "UNREAD"],
    from: "Bob Sample <bob@devteam-sample.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Re: API Migration Timeline",
    snippet:
      "Hey! So I looked into the v2 migration and honestly it's going to take longer than we thought...",
    body: `Hey!

So I looked into the v2 migration and honestly it's going to take longer than we thought. The auth layer needs a complete rewrite because the new OAuth2.1 spec changes how we handle token rotation.

Here's where I'm at:
- Auth service: needs 2 more weeks (was estimated at 1)
- Rate limiting: done, deployed to staging
- Pagination: 90% done, just need cursor-based impl for /search
- Webhooks v2: haven't started, blocked on auth

I think we should push the cutover date to March 15 instead of March 1. We can run both APIs in parallel until then.

Also — can we chat about the breaking changes doc? I want to make sure we're not missing anything before we send it to external devs.

Lmk when you're free to sync.

Bob`,
    date: "2026-02-09T08:42:00Z",
    isRead: false,
  },
  {
    id: "msg-003",
    threadId: "thread-003",
    labelIds: ["INBOX"],
    from: "Carol Design <carol@design-sample.com>",
    to: ["me@example.com"],
    cc: ["alice@example-corp.com"],
    subject: "Team offsite planning - venue options",
    snippet:
      "Hi there, I've narrowed down the venue options for our March offsite to three finalists...",
    body: `Hi there,

I've narrowed down the venue options for our March offsite to three finalists. Here's a quick comparison:

1. The Watershed (Napa Valley)
   - Capacity: 40 people
   - Cost: $8,500 for 2 days
   - Pros: Beautiful setting, great food, wine tasting activity included
   - Cons: 2hr drive from SF, limited AV equipment

2. Convene (SF Downtown)
   - Capacity: 60 people
   - Cost: $6,200 for 2 days
   - Pros: Central location, excellent AV, catering included
   - Cons: Less "offsite" feel, corporate vibe

3. Cavallo Point (Sausalito)
   - Capacity: 45 people
   - Cost: $9,800 for 2 days
   - Pros: Stunning views, unique space, team building activities
   - Cons: Most expensive, limited parking

I'm leaning toward Cavallo Point — the setting really encourages the kind of creative thinking we want for strategy sessions. But Convene is the practical choice if budget is tight.

Could you let me know your preference by Friday? I need to put down a deposit.

Thanks,
Carol`,
    date: "2026-02-08T16:30:00Z",
    isRead: true,
  },
  {
    id: "msg-004",
    threadId: "thread-004",
    labelIds: ["INBOX", "UNREAD"],
    from: "Dan Dev <dan@example-corp.com>",
    to: ["me@example.com"],
    cc: ["bob@devteam-sample.com"],
    subject: "PR #456 - Review needed: Streaming response handler",
    snippet:
      "I've opened PR #456 for the streaming response handler. This implements the SSE-based approach we discussed...",
    body: `I've opened PR #456 for the streaming response handler. This implements the SSE-based approach we discussed last week.

Changes:
- New StreamingResponseHandler class with backpressure support
- Updated the API client to support streaming via EventSource
- Added retry logic with exponential backoff (max 3 retries)
- Unit tests covering happy path, timeout, and reconnection scenarios

A few design decisions I'd like your input on:

1. I went with a pull-based approach for backpressure rather than buffering. This means the consumer controls the rate, but it adds complexity to the API surface.

2. For the retry logic, I'm using a jitter factor of 0.5. Should we make this configurable?

3. The EventSource polyfill adds ~4KB to the bundle. Worth it for cross-browser support, or should we drop IE/legacy Edge?

I've also added a performance benchmark — streaming 10K events takes ~340ms on my machine, which is a 3x improvement over the polling approach.

Let me know if you have questions. I'm around all day.

- Dan`,
    date: "2026-02-08T14:15:00Z",
    isRead: false,
  },
  {
    id: "msg-005",
    threadId: "thread-005",
    labelIds: ["INBOX"],
    from: "Eve Legal <eve@legal-sample.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Updated vendor contract - Cloudflare renewal",
    snippet:
      "Please find attached the updated Cloudflare Enterprise contract for your review...",
    body: `Hi,

Please find attached the updated Cloudflare Enterprise contract for your review. Key changes from the previous version:

- Term: 2 years (previously 1 year)
- Annual cost: $48,000 (8% discount for multi-year commitment)
- Added: Workers Unbound tier (500M requests/month)
- Added: R2 storage (1TB included, $0.015/GB overage)
- Removed: Rate limiting add-on (now included in Enterprise tier)

I've highlighted the sections that changed in yellow. The main thing to watch is the auto-renewal clause in Section 7.2 — it auto-renews for another 2 years unless we give 90 days notice. I'd recommend setting a calendar reminder.

Also, they removed the SLA credit for <99.99% uptime that was in the original. I've pushed back on this and they're reviewing internally. Might be a dealbreaker.

Please review and let me know if you're comfortable proceeding, or if you'd like me to negotiate further.

Best,
Eve Legal
Senior Legal Counsel`,
    date: "2026-02-08T11:00:00Z",
    isRead: true,
  },
  {
    id: "msg-006",
    threadId: "thread-006",
    labelIds: ["INBOX"],
    from: "Alice Example <alice@example-corp.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Re: Hiring update - Senior Frontend Engineer",
    snippet:
      "Quick update on the frontend role. We had 3 great final-round candidates this week...",
    body: `Quick update on the frontend role.

We had 3 great final-round candidates this week:

1. Jordan R. - 7 years exp, ex-Stripe. Strongest technical interview we've had. Wants $195K + equity. Available in 2 weeks.

2. Anika D. - 5 years exp, currently at Vercel. Amazing portfolio, deep Next.js expertise. Wants $180K + equity. 4 week notice period.

3. Marcus W. - 6 years exp, ex-Linear. Great system design, excellent culture fit. Wants $185K + equity. Available immediately.

My ranking: Jordan > Marcus > Anika, though honestly any of them would be great. Jordan's Stripe experience is directly relevant to what we're building.

Budget for the role was $170-190K. Jordan is slightly above range but I think worth it.

Want to debrief tomorrow morning? I'd like to make an offer before the weekend.

Best regards,
Alice`,
    date: "2026-02-07T17:45:00Z",
    isRead: true,
  },
  {
    id: "msg-007",
    threadId: "thread-007",
    labelIds: ["INBOX", "UNREAD"],
    from: "Frank Ops <frank@ops-sample.com>",
    to: ["me@example.com", "team@example-corp.com"],
    cc: [],
    subject: "Production incident post-mortem: Feb 6 outage",
    snippet:
      "Here's the post-mortem for Thursday's 47-minute outage. Root cause was a database connection pool exhaustion...",
    body: `Team,

Here's the post-mortem for Thursday's 47-minute outage (14:23 - 15:10 UTC).

Timeline:
- 14:23: Alerts fire for elevated 5xx rates on /api/v1/events
- 14:25: On-call (me) acknowledges, begins investigation
- 14:31: Identified — database connection pool exhausted (max 100 connections)
- 14:35: Root cause found — a new background job was holding connections open for batch processing
- 14:42: Fix deployed — moved batch job to a separate connection pool
- 15:10: All metrics back to normal, incident resolved

Root cause: The batch analytics job deployed at 13:00 was using the primary connection pool instead of the batch pool. Under load, it consumed 60+ connections, leaving insufficient capacity for API requests.

Impact:
- ~12,000 failed API requests (affecting 340 unique customers)
- 47 minutes total downtime
- No data loss

Action items:
1. [P0] Add connection pool monitoring alerts (assigned: Frank, due: Feb 10)
2. [P1] Implement connection pool isolation for batch jobs (assigned: Dan, due: Feb 14)
3. [P2] Add pre-deploy checks for connection pool configuration (assigned: Bob, due: Feb 21)

Let me know if you have questions or want to discuss further.

Frank Ops
Site Reliability Engineer`,
    date: "2026-02-07T10:30:00Z",
    isRead: false,
  },
  {
    id: "msg-008",
    threadId: "thread-008",
    labelIds: ["INBOX"],
    from: "Carol Design <carol@design-sample.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Brand refresh mockups - Round 2",
    snippet:
      "Hi! Attached are the round 2 mockups incorporating your feedback. Main changes: softer color palette...",
    body: `Hi!

Attached are the round 2 mockups incorporating your feedback from last week. Main changes:

1. Softer color palette — moved from the deep indigo to a lighter violet/slate combination
2. Typography — switched from Inter to Geist Sans for a more modern feel
3. Logo refinement — simplified the mark, removed the inner diamond detail
4. Dark mode — fully designed this time (see pages 8-14)

I think the new direction feels much more approachable while still being professional. The dark mode turned out particularly well.

One thing I want to flag: the marketing team has asked if we can keep the original orange accent color for CTAs. I think it clashes with the new palette, but I've mocked up both versions (pages 15-16) so you can compare.

Can we do a 30-min review session this week? I'd love to walk through the rationale for some of the decisions.

Thanks,
Carol`,
    date: "2026-02-06T15:20:00Z",
    isRead: true,
  },
  {
    id: "msg-009",
    threadId: "thread-009",
    labelIds: ["INBOX"],
    from: "Bob Sample <bob@devteam-sample.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Quick question about the caching strategy",
    snippet:
      "Hey, quick one — for the invariant cache, should we use Redis or just in-memory with LRU eviction?",
    body: `Hey, quick one —

For the invariant cache, should we use Redis or just in-memory with LRU eviction?

Redis pros: shared across instances, survives restarts
In-memory pros: way faster, simpler, no extra infra

Given our current scale (~500 req/s) I'm leaning in-memory. We can always add Redis later.

Thoughts?`,
    date: "2026-02-06T09:10:00Z",
    isRead: true,
  },
  {
    id: "msg-010",
    threadId: "thread-010",
    labelIds: ["INBOX"],
    from: "Dan Dev <dan@example-corp.com>",
    to: ["me@example.com", "bob@devteam-sample.com"],
    cc: ["alice@example-corp.com"],
    subject: "RFC: Event-driven architecture for notifications",
    snippet:
      "I've drafted an RFC for moving our notification system to an event-driven architecture...",
    body: `Team,

I've drafted an RFC for moving our notification system to an event-driven architecture. The doc is in Notion but here's the TL;DR:

Current state: Synchronous notification dispatch in API handlers. This adds 200-400ms latency to every write operation and creates tight coupling between services.

Proposed state: Event bus (AWS EventBridge) with async consumers for each notification channel (email, Slack, in-app, push).

Benefits:
- Decouple notification logic from core API
- Reduce write latency by ~300ms average
- Enable easy addition of new channels
- Better retry/DLQ handling
- Per-channel rate limiting

Trade-offs:
- Added complexity (new infra to manage)
- Eventual consistency for notifications
- Need to handle out-of-order delivery

Estimated effort: 3-4 weeks for 2 engineers.

I'd like to discuss in our next architecture review (Thursday). Please skim the full doc beforehand if you can.

Link: [Notion RFC - Event-Driven Notifications]

Thanks,
Dan`,
    date: "2026-02-05T14:00:00Z",
    isRead: true,
  },
]

// ---------------------------------------------------------------------------
// Mock Threads
// ---------------------------------------------------------------------------

export const MOCK_THREADS: GmailThread[] = MOCK_MESSAGES.map((msg) => ({
  id: msg.threadId,
  messages: [msg],
  subject: msg.subject,
  snippet: msg.snippet,
  lastMessageDate: msg.date,
}))

// ---------------------------------------------------------------------------
// Mock Contacts
// ---------------------------------------------------------------------------

export const MOCK_CONTACTS: Contact[] = [
  {
    id: "contact-001",
    displayName: "Alice Example",
    identities: {
      email: ["alice@example-corp.com"],
      slack: ["@alice"],
    },
    styleProfileId: "profile-001",
    relationship: "colleague",
    metadata: { department: "Revenue", title: "VP of Sales" },
  },
  {
    id: "contact-002",
    displayName: "Bob Sample",
    identities: {
      email: ["bob@devteam-sample.com"],
      slack: ["@bobs"],
    },
    styleProfileId: "profile-002",
    relationship: "colleague",
    metadata: { department: "Engineering", title: "Senior Backend Engineer" },
  },
  {
    id: "contact-003",
    displayName: "Carol Design",
    identities: {
      email: ["carol@design-sample.com"],
      slack: ["@carol"],
    },
    styleProfileId: "profile-003",
    relationship: "colleague",
    metadata: { department: "Design", title: "Lead Designer" },
  },
  {
    id: "contact-004",
    displayName: "Dan Dev",
    identities: {
      email: ["dan@example-corp.com"],
      slack: ["@dand"],
    },
    styleProfileId: "profile-004",
    relationship: "colleague",
    metadata: { department: "Engineering", title: "Staff Engineer" },
  },
  {
    id: "contact-005",
    displayName: "Eve Legal",
    identities: {
      email: ["eve@legal-sample.com"],
      slack: ["@evel"],
    },
    styleProfileId: "profile-005",
    relationship: "external",
    metadata: { company: "Legal Sample Co", title: "Senior Legal Counsel" },
  },
  {
    id: "contact-006",
    displayName: "Frank Ops",
    identities: {
      email: ["frank@ops-sample.com"],
      slack: ["@franko"],
    },
    styleProfileId: "profile-006",
    relationship: "colleague",
    metadata: { department: "Infrastructure", title: "Site Reliability Engineer" },
  },
]

// ---------------------------------------------------------------------------
// Mock Style Profiles
// ---------------------------------------------------------------------------

export const MOCK_PROFILES: Map<string, StyleProfile> = new Map([
  [
    "profile-001",
    {
      contactId: "contact-001",
      source: "email-analysis",
      confidence: 0.92,
      dataPoints: 147,
      lastUpdated: "2026-02-08T10:00:00Z",
      dimensions: {
        analyticalThinking: 0.8,
        clout: 0.7,
        authenticity: 0.9,
        emotionalTone: 0.4,
        formality: 0.1,
        conciseness: 0.7,
      },
      patterns: {
        greetingStyle: "Hi team,",
        signoffStyle: "Best regards,",
        preferredFormat: "bullet-points",
        usesHeadings: false,
        usesBulletPoints: true,
        usesNumberedLists: true,
        usesTables: false,
        averageSentenceLength: 18,
        averageMessageLength: 320,
        typicalResponseTime: 3600,
      },
      overrides: null,
    },
  ],
  [
    "profile-002",
    {
      contactId: "contact-002",
      source: "email-analysis",
      confidence: 0.88,
      dataPoints: 203,
      lastUpdated: "2026-02-09T08:00:00Z",
      dimensions: {
        analyticalThinking: 0.3,
        clout: 0.2,
        authenticity: 0.4,
        emotionalTone: 0.8,
        formality: 0.1,
        conciseness: 0.3,
      },
      patterns: {
        greetingStyle: "Hey!",
        signoffStyle: "",
        preferredFormat: "prose",
        usesHeadings: false,
        usesBulletPoints: false,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 12,
        averageMessageLength: 120,
        typicalResponseTime: 1800,
      },
      overrides: null,
    },
  ],
  [
    "profile-003",
    {
      contactId: "contact-003",
      source: "email-analysis",
      confidence: 0.85,
      dataPoints: 89,
      lastUpdated: "2026-02-07T16:00:00Z",
      dimensions: {
        analyticalThinking: 0.7,
        clout: 0.5,
        authenticity: 0.7,
        emotionalTone: 0.3,
        formality: 0.3,
        conciseness: 0.6,
      },
      patterns: {
        greetingStyle: "Hi!",
        signoffStyle: "Thanks,",
        preferredFormat: "numbered-list",
        usesHeadings: false,
        usesBulletPoints: true,
        usesNumberedLists: true,
        usesTables: false,
        averageSentenceLength: 16,
        averageMessageLength: 280,
        typicalResponseTime: 7200,
      },
      overrides: null,
    },
  ],
  [
    "profile-004",
    {
      contactId: "contact-004",
      source: "email-analysis",
      confidence: 0.91,
      dataPoints: 176,
      lastUpdated: "2026-02-08T14:00:00Z",
      dimensions: {
        analyticalThinking: 0.6,
        clout: 0.5,
        authenticity: 0.8,
        emotionalTone: 0.9,
        formality: 0.0,
        conciseness: 0.6,
      },
      patterns: {
        greetingStyle: "",
        signoffStyle: "Thanks,",
        preferredFormat: "bullet-points",
        usesHeadings: false,
        usesBulletPoints: true,
        usesNumberedLists: true,
        usesTables: false,
        averageSentenceLength: 15,
        averageMessageLength: 250,
        typicalResponseTime: 5400,
      },
      overrides: null,
    },
  ],
  [
    "profile-005",
    {
      contactId: "contact-005",
      source: "email-analysis",
      confidence: 0.79,
      dataPoints: 34,
      lastUpdated: "2026-02-08T11:00:00Z",
      dimensions: {
        analyticalThinking: 0.7,
        clout: 0.9,
        authenticity: 0.8,
        emotionalTone: 0.5,
        formality: 0.0,
        conciseness: 0.7,
      },
      patterns: {
        greetingStyle: "Hi,",
        signoffStyle: "Best,",
        preferredFormat: "bullet-points",
        usesHeadings: false,
        usesBulletPoints: true,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 20,
        averageMessageLength: 300,
        typicalResponseTime: 14400,
      },
      overrides: null,
    },
  ],
  [
    "profile-006",
    {
      contactId: "contact-006",
      source: "email-analysis",
      confidence: 0.86,
      dataPoints: 62,
      lastUpdated: "2026-02-07T10:00:00Z",
      dimensions: {
        analyticalThinking: 0.6,
        clout: 0.6,
        authenticity: 0.9,
        emotionalTone: 0.85,
        formality: 0.0,
        conciseness: 0.7,
      },
      patterns: {
        greetingStyle: "Team,",
        signoffStyle: "",
        preferredFormat: "structured",
        usesHeadings: true,
        usesBulletPoints: true,
        usesNumberedLists: true,
        usesTables: false,
        averageSentenceLength: 14,
        averageMessageLength: 350,
        typicalResponseTime: 3600,
      },
      overrides: null,
    },
  ],
])

// ---------------------------------------------------------------------------
// Mock Invariant — sample extraction result
// ---------------------------------------------------------------------------

export const MOCK_INVARIANT: EmailInvariant = {
  id: "inv-001",
  sourceEmailId: "msg-001",
  extractedAt: "2026-02-09T09:16:00Z",
  modelUsed: "gemini-2.0-flash",
  confidence: 0.94,
  subject: "Q4 Revenue Report - Final Numbers",
  facts: [
    {
      content: "Q4 total revenue was $4.2M, 12% above target",
      confidence: 0.98,
      sourceQuote: "Total revenue: $4.2M (12% above target)",
    },
    {
      content: "14 new enterprise accounts generated $1.8M in new ARR",
      confidence: 0.97,
      sourceQuote: "New ARR: $1.8M from 14 new enterprise accounts",
    },
    {
      content: "Churn rate improved from 3.4% to 2.1%",
      confidence: 0.96,
      sourceQuote: "Churn rate: 2.1% (down from 3.4% in Q3)",
    },
    {
      content: "Apex Corp partnership contributed $620K",
      confidence: 0.95,
      sourceQuote:
        "the partnership with Apex Corp, which alone brought in $620K",
    },
    {
      content: "APAC expansion contributed 22% of new revenue",
      confidence: 0.93,
      sourceQuote: "APAC expansion contributed 22% of new revenue",
    },
  ],
  actionItems: [
    {
      description: "Review Q4 report and provide feedback",
      assignee: "team",
      dueDate: "2026-02-11T23:59:00Z",
      priority: "high",
      status: "pending",
    },
    {
      description: "Incorporate feedback into board deck",
      assignee: "Alice Example",
      dueDate: "2026-02-12T12:00:00Z",
      priority: "high",
      status: "pending",
    },
  ],
  questions: [
    {
      question: "Can everyone review by Wednesday EOD?",
      askedBy: "Alice Example",
      answered: false,
      answer: null,
    },
  ],
  decisions: [
    {
      description: "Highlight churn improvement in board deck",
      madeBy: "Alice Example",
      date: "2026-02-09",
      rationale: "Best quarter ever for churn rate",
    },
  ],
  context: {
    topic: "Q4 Revenue Report",
    project: "Board Reporting",
    urgency: "high",
    category: "finance",
  },
  sentiment: {
    overall: "positive",
    confidence: 0.91,
    toneMarkers: ["accomplished", "professional", "collaborative"],
  },
  references: [
    {
      type: "event",
      value: "Board meeting Thursday",
      label: "Board Meeting",
    },
    {
      type: "other",
      value: "Apex Corp partnership",
      label: "Apex Corp",
    },
  ],
  threadContext: {
    position: 1,
    totalMessages: 1,
    isReply: false,
    isForward: false,
    previousInvariantId: null,
  },
}

// ---------------------------------------------------------------------------
// Generate a mock invariant from any message
// ---------------------------------------------------------------------------

export function generateMockInvariant(message: GmailMessage): EmailInvariant {
  const bodyLower = message.body.toLowerCase()
  const hasDeadline = bodyLower.includes("by") && (bodyLower.includes("friday") || bodyLower.includes("eod") || bodyLower.includes("wednesday") || bodyLower.includes("due"))
  const hasQuestion = message.body.includes("?")
  const isPositive = bodyLower.includes("great") || bodyLower.includes("thanks") || bodyLower.includes("appreciate") || bodyLower.includes("good")
  const isUrgent = bodyLower.includes("urgent") || bodyLower.includes("asap") || bodyLower.includes("immediately") || bodyLower.includes("p0")

  // Extract sentences that look like facts (containing numbers or proper nouns)
  const sentences = message.body.split(/[.!]\s+/).filter(s => s.length > 20 && s.length < 200)
  const factSentences = sentences.filter(s =>
    /\d/.test(s) || /\$/.test(s) || /[A-Z][a-z]+\s[A-Z]/.test(s)
  ).slice(0, 4)

  // Extract questions
  const questions = message.body.split(/[?]/).slice(0, -1).map(q => {
    const lastSentence = q.split(/[.!]\s+/).pop()?.trim() || q.trim()
    return lastSentence
  }).filter(q => q.length > 10 && q.length < 200).slice(0, 3)

  return {
    id: `inv-${message.id}`,
    sourceEmailId: message.id,
    extractedAt: new Date().toISOString(),
    modelUsed: "gemini-2.0-flash",
    confidence: 0.82 + Math.random() * 0.12,
    subject: message.subject,
    facts: factSentences.map(s => ({
      content: s.replace(/^\s*[-•*]\s*/, "").trim().slice(0, 120),
      confidence: 0.75 + Math.random() * 0.2,
      sourceQuote: s.trim().slice(0, 120),
    })),
    actionItems: hasDeadline ? [{
      description: `Review and respond to: ${message.subject}`,
      assignee: null,
      dueDate: null,
      priority: isUrgent ? "high" as const : "medium" as const,
      status: "pending" as const,
    }] : [],
    questions: questions.map(q => ({
      question: q.endsWith("?") ? q : q + "?",
      askedBy: message.from.match(/^(.+?)\s*</)?.[1] || message.from,
      answered: false,
      answer: null,
    })),
    decisions: [],
    context: {
      topic: message.subject.replace(/^(Re:|Fwd:)\s*/i, ""),
      project: null,
      urgency: isUrgent ? "high" as const : hasDeadline ? "medium" as const : "low" as const,
      category: "general",
    },
    sentiment: {
      overall: isPositive ? "positive" as const : "neutral" as const,
      confidence: 0.7 + Math.random() * 0.2,
      toneMarkers: [
        "professional",
        ...(isPositive ? ["appreciative"] : []),
        ...(isUrgent ? ["urgent"] : []),
      ],
    },
    references: [],
    threadContext: {
      position: 1,
      totalMessages: 1,
      isReply: message.subject.startsWith("Re:"),
      isForward: message.subject.startsWith("Fwd:"),
      previousInvariantId: null,
    },
  }
}

// ---------------------------------------------------------------------------
// Compose mock invariant — used for simulated live extraction
// ---------------------------------------------------------------------------

export const MOCK_COMPOSE_INVARIANT: EmailInvariant = {
  id: "inv-compose",
  sourceEmailId: "draft",
  extractedAt: new Date().toISOString(),
  modelUsed: "gemini-2.0-flash",
  confidence: 0.87,
  subject: "Draft",
  facts: [
    {
      content: "A meeting is being proposed or referenced",
      confidence: 0.82,
      sourceQuote: null,
    },
  ],
  actionItems: [
    {
      description: "Schedule follow-up meeting",
      assignee: null,
      dueDate: null,
      priority: "medium",
      status: "pending",
    },
  ],
  questions: [],
  decisions: [],
  context: {
    topic: "Follow-up",
    project: null,
    urgency: "medium",
    category: "general",
  },
  sentiment: {
    overall: "neutral",
    confidence: 0.75,
    toneMarkers: ["professional"],
  },
  references: [],
  threadContext: {
    position: 1,
    totalMessages: 1,
    isReply: false,
    isForward: false,
    previousInvariantId: null,
  },
}
