// ---------------------------------------------------------------------------
// Style dimensions — all values normalized to 0-1
// Based on LIWC summary variables + Heylighen-Dewaele formality + CSI conciseness
// ---------------------------------------------------------------------------

export interface StyleDimensions {
  analyticalThinking: number // LIWC: logical/hierarchical ↔ narrative/personal
  clout: number              // LIWC: confident/assertive ↔ tentative/humble
  authenticity: number       // LIWC: personal/honest ↔ guarded/polished
  emotionalTone: number      // LIWC: positive/upbeat ↔ negative/anxious
  formality: number          // H-D: casual register ↔ professional register
  conciseness: number        // CSI: verbose/rambling ↔ terse/to-the-point
}

// ---------------------------------------------------------------------------
// Style patterns — qualitative writing-style signals
// ---------------------------------------------------------------------------

export interface StylePatterns {
  greetingStyle: string
  signoffStyle: string
  preferredFormat: string
  usesHeadings: boolean
  usesBulletPoints: boolean
  usesNumberedLists: boolean
  usesTables: boolean
  averageSentenceLength: number
  averageMessageLength: number
  typicalResponseTime: number
}

// ---------------------------------------------------------------------------
// Style profile — aggregated writing style for a contact
// ---------------------------------------------------------------------------

export interface StyleProfile {
  contactId: string
  source: string
  confidence: number
  dataPoints: number
  lastUpdated: string
  dimensions: StyleDimensions
  patterns: StylePatterns
  overrides: Partial<StyleDimensions> | null
}

// ---------------------------------------------------------------------------
// Contact
// ---------------------------------------------------------------------------

export interface ContactIdentities {
  email: string[]
  slack: string[]
}

export interface Contact {
  id: string
  displayName: string
  identities: ContactIdentities
  styleProfileId: string | null
  relationship: string
  metadata: Record<string, unknown>
}

// ---------------------------------------------------------------------------
// Email invariant sub-types
// ---------------------------------------------------------------------------

export interface InvariantFact {
  content: string
  confidence: number
  sourceQuote: string | null
}

export interface InvariantActionItem {
  description: string
  assignee: string | null
  dueDate: string | null
  priority: "low" | "medium" | "high"
  status: "pending" | "completed" | "cancelled"
}

export interface InvariantQuestion {
  question: string
  askedBy: string | null
  answered: boolean
  answer: string | null
}

export interface InvariantDecision {
  description: string
  madeBy: string | null
  date: string | null
  rationale: string | null
}

export interface InvariantContext {
  topic: string
  project: string | null
  urgency: "low" | "medium" | "high"
  category: string
}

export interface InvariantSentiment {
  overall: "positive" | "neutral" | "negative"
  confidence: number
  toneMarkers: string[]
}

export interface InvariantReference {
  type: "url" | "document" | "person" | "event" | "other"
  value: string
  label: string | null
}

export interface ThreadContext {
  position: number
  totalMessages: number
  isReply: boolean
  isForward: boolean
  previousInvariantId: string | null
}

// ---------------------------------------------------------------------------
// Email invariant — the model-extracted semantic core of an email
// ---------------------------------------------------------------------------

export interface EmailInvariant {
  id: string
  sourceEmailId: string
  extractedAt: string
  modelUsed: string
  confidence: number
  subject: string
  facts: InvariantFact[]
  actionItems: InvariantActionItem[]
  questions: InvariantQuestion[]
  decisions: InvariantDecision[]
  context: InvariantContext
  sentiment: InvariantSentiment
  references: InvariantReference[]
  threadContext: ThreadContext
}

// ---------------------------------------------------------------------------
// Rendered email — an invariant re-rendered for a specific contact style
// ---------------------------------------------------------------------------

export interface RenderedEmail {
  id: string
  invariantId: string
  targetContactId: string
  styleProfileVersion: number
  subject: string
  body: {
    html: string
    plainText: string
  }
  metadata: Record<string, unknown>
}

// ---------------------------------------------------------------------------
// User preferences
// ---------------------------------------------------------------------------

export interface UserPreferences {
  userId: string
  reading: {
    defaultView: "comfortable" | "compact" | "split"
    threadGrouping: boolean
    previewLines: number
    autoParsing: boolean
  }
  composing: {
    defaultStyleProfile: string | null
    autoSuggestions: boolean
    spellCheck: boolean
    signatureId: string | null
  }
  privacy: {
    localProcessingOnly: boolean
    cacheInvariants: boolean
    cacheDurationDays: number
    shareAnalytics: boolean
  }
}

// ---------------------------------------------------------------------------
// Gmail types
// ---------------------------------------------------------------------------

export interface GmailMessage {
  id: string
  threadId: string
  labelIds: string[]
  from: string
  to: string[]
  cc: string[]
  subject: string
  snippet: string
  body: string
  date: string
  isRead: boolean
}

export interface GmailThread {
  id: string
  messages: GmailMessage[]
  subject: string
  snippet: string
  lastMessageDate: string
}

// ---------------------------------------------------------------------------
// Slack types
// ---------------------------------------------------------------------------

export interface SlackUser {
  id: string
  teamId: string
  name: string
  realName: string
  email: string
  avatarUrl: string
  isBot: boolean
}

export interface SlackChannel {
  id: string
  name: string
  isPrivate: boolean
  isDm: boolean
  isGroupDm: boolean
  topic: string
  memberCount: number
  lastMessageTs: string
  lastMessagePreview: string
  unreadCount: number
}

export interface SlackAttachment {
  title: string
  text: string
  imageUrl: string | null
  fallback: string
}

export interface SlackReaction {
  name: string
  count: number
  users: string[]
}

export interface SlackMessage {
  ts: string
  channelId: string
  userId: string
  text: string
  threadTs: string | null
  replyCount: number
  isLinkShare: boolean
  isSystemMessage: boolean
  subtype: string | null
  attachments: SlackAttachment[]
  reactions: SlackReaction[]
  editedTs: string | null
}

export interface SlackTokens {
  userId: string
  accessToken: string
  teamId: string
  teamName: string
  botUserId: string | null
  authedUserId: string
  scope: string
  createdAt: string
  updatedAt: string
}
