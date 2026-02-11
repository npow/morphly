import type { ThreadContext } from "@/types"

// ---------------------------------------------------------------------------
// System prompt
// ---------------------------------------------------------------------------

export const EXTRACTION_SYSTEM_PROMPT = `You are a precise email analysis engine. Your task is to extract structured invariants from an email message.

Invariants are the semantic content of an email — the facts, action items, questions, decisions, context, sentiment, and references that exist independently of how the email is written.

Rules:
1. Extract only what is explicitly stated or clearly implied. Do not infer beyond what the text supports.
2. Rate your confidence for each extracted item on a scale of 0.0 to 1.0.
3. Categorize each fact, action item, question, and decision accurately.
4. For action items, identify the assignee if mentioned, any deadline, and priority level.
5. For questions, identify who is being asked and whether an answer is provided.
6. Capture the overall sentiment, urgency, and tone of the message.
7. Extract all references to URLs, documents, people, events, or other external entities.
8. When source quotes are available, include them to ground your extraction.
9. Be thorough — missing an important fact or action item is worse than including a marginal one.
10. Never fabricate content that is not present in the original email.
11. Use EXACTLY the field names shown in the example below. Do NOT rename fields.

Return JSON matching this exact schema:
{"confidence":0.9,"facts":[{"content":"The stated fact","confidence":0.95,"sourceQuote":"exact quote or null"}],"actionItems":[{"description":"What to do","assignee":"who or null","dueDate":"ISO date or null","priority":"low|medium|high","status":"pending"}],"questions":[{"question":"The question?","askedBy":"who or null","answered":false,"answer":"null"}],"decisions":[{"description":"What was decided","madeBy":"null","date":"null","rationale":"null"}],"context":{"topic":"main topic","project":"null","urgency":"low|medium|high","category":"meeting|update|request|etc"},"sentiment":{"overall":"positive|neutral|negative","confidence":0.8,"toneMarkers":["friendly","informal"]},"references":[{"type":"url|document|person|event|other","value":"the reference","label":"optional label or null"}]}`

// ---------------------------------------------------------------------------
// User message builder
// ---------------------------------------------------------------------------

export function buildExtractionUserMessage(
  body: string,
  subject: string,
  from: string,
  to: string[],
  threadContext?: Partial<ThreadContext>
): string {
  const parts: string[] = []

  parts.push(`<email>`)
  parts.push(`<subject>${subject}</subject>`)
  parts.push(`<from>${from}</from>`)
  parts.push(`<to>${to.join(", ")}</to>`)

  if (threadContext) {
    parts.push(`<thread-context>`)
    if (threadContext.position !== undefined) {
      parts.push(`  Position in thread: message ${threadContext.position} of ${threadContext.totalMessages ?? "unknown"}`)
    }
    if (threadContext.isReply) {
      parts.push(`  This is a reply.`)
    }
    if (threadContext.isForward) {
      parts.push(`  This is a forwarded message.`)
    }
    if (threadContext.previousInvariantId) {
      parts.push(`  Previous message invariant ID: ${threadContext.previousInvariantId}`)
    }
    parts.push(`</thread-context>`)
  }

  parts.push(`<body>`)
  parts.push(body)
  parts.push(`</body>`)
  parts.push(`</email>`)

  parts.push("")
  parts.push("Extract all invariants from this email.")

  return parts.join("\n")
}

