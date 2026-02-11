import { chatJSON } from "@/lib/llm"
import { randomUUID } from "node:crypto"
import type {
  EmailInvariant,
  ThreadContext,
  InvariantFact,
  InvariantActionItem,
  InvariantQuestion,
  InvariantDecision,
  InvariantContext,
  InvariantSentiment,
  InvariantReference,
} from "@/types"
import {
  EXTRACTION_SYSTEM_PROMPT,
  buildExtractionUserMessage,
} from "./prompts"

// ---------------------------------------------------------------------------
// Main extraction function
// ---------------------------------------------------------------------------

export async function extractInvariants(
  body: string,
  options: {
    emailId?: string
    subject: string
    from: string
    to: string[]
    threadContext?: Partial<ThreadContext>
  }
): Promise<EmailInvariant> {
  const emailId = options.emailId ?? randomUUID()

  const userMessage = buildExtractionUserMessage(
    body,
    options.subject,
    options.from,
    options.to,
    options.threadContext
  )

  const raw = await chatJSON<Record<string, unknown>>(
    EXTRACTION_SYSTEM_PROMPT,
    userMessage
  )

  // Normalize common LLM field name variations
  const extracted = normalizeExtraction(raw)

  return buildInvariant(extracted, {
    emailId,
    subject: options.subject,
    threadContext: options.threadContext,
  })
}

// ---------------------------------------------------------------------------
// Internal types for raw extraction output
// ---------------------------------------------------------------------------

interface ExtractedInput {
  confidence: number
  facts: Array<{
    content: string
    confidence: number
    sourceQuote?: string | null
  }>
  actionItems: Array<{
    description: string
    assignee?: string | null
    dueDate?: string | null
    priority: "low" | "medium" | "high"
    status?: "pending" | "completed" | "cancelled"
  }>
  questions: Array<{
    question: string
    askedBy?: string | null
    answered?: boolean
    answer?: string | null
  }>
  decisions: Array<{
    description: string
    madeBy?: string | null
    date?: string | null
    rationale?: string | null
  }>
  context: {
    topic: string
    project?: string | null
    urgency: "low" | "medium" | "high"
    category: string
  }
  sentiment: {
    overall: "positive" | "neutral" | "negative"
    confidence: number
    toneMarkers: string[]
  }
  references: Array<{
    type: "url" | "document" | "person" | "event" | "other"
    value: string
    label?: string | null
  }>
}

// ---------------------------------------------------------------------------
// Normalize LLM output to expected schema
// ---------------------------------------------------------------------------

function normalizeExtraction(raw: Record<string, unknown>): ExtractedInput {
  // Normalize facts: LLM sometimes uses "fact" instead of "content"
  const facts = (raw.facts as Array<Record<string, unknown>> ?? []).map((f) => ({
    content: (f.content ?? f.fact ?? f.text ?? f.statement ?? "") as string,
    confidence: (f.confidence ?? 0.8) as number,
    sourceQuote: (f.sourceQuote ?? f.source_quote ?? null) as string | null,
  }))

  // Normalize action items
  const actionItems = (raw.actionItems ?? raw.action_items ?? []) as Array<Record<string, unknown>>

  // Normalize questions
  const questions = (raw.questions ?? []) as Array<Record<string, unknown>>

  // Normalize decisions
  const decisions = (raw.decisions ?? []) as Array<Record<string, unknown>>

  // Normalize references: LLM sometimes omits "value"
  const references = (raw.references ?? []) as Array<Record<string, unknown>>
  const normalizedRefs = references.map((r) => ({
    type: (r.type ?? "other") as string,
    value: (r.value ?? r.name ?? r.reference ?? r.label ?? "") as string,
    label: (r.label ?? null) as string | null,
  }))

  // Normalize context
  const context = (raw.context ?? {}) as Record<string, unknown>

  // Normalize sentiment
  const sentiment = (raw.sentiment ?? {}) as Record<string, unknown>

  return {
    confidence: (raw.confidence ?? 0.7) as number,
    facts,
    actionItems: actionItems.map((a) => ({
      description: (a.description ?? a.action ?? a.task ?? "") as string,
      assignee: (a.assignee ?? null) as string | null,
      dueDate: (a.dueDate ?? a.due_date ?? null) as string | null,
      priority: (a.priority ?? "medium") as "low" | "medium" | "high",
      status: (a.status ?? "pending") as "pending" | "completed" | "cancelled",
    })),
    questions: questions.map((q) => ({
      question: (q.question ?? q.text ?? "") as string,
      askedBy: (q.askedBy ?? q.asked_by ?? null) as string | null,
      answered: (q.answered ?? false) as boolean,
      answer: (q.answer ?? null) as string | null,
    })),
    decisions: decisions.map((d) => ({
      description: (d.description ?? d.decision ?? "") as string,
      madeBy: (d.madeBy ?? d.made_by ?? null) as string | null,
      date: (d.date ?? null) as string | null,
      rationale: (d.rationale ?? null) as string | null,
    })),
    context: {
      topic: (context.topic ?? "") as string,
      project: (context.project ?? null) as string | null,
      urgency: (context.urgency ?? "medium") as "low" | "medium" | "high",
      category: (context.category ?? "general") as string,
    },
    sentiment: {
      overall: (sentiment.overall ?? "neutral") as "positive" | "neutral" | "negative",
      confidence: (sentiment.confidence ?? 0.5) as number,
      toneMarkers: (sentiment.toneMarkers ?? sentiment.tone_markers ?? []) as string[],
    },
    references: normalizedRefs as ExtractedInput["references"],
  }
}

// ---------------------------------------------------------------------------
// Build invariant from extraction output
// ---------------------------------------------------------------------------

function buildInvariant(
  extracted: ExtractedInput,
  meta: {
    emailId: string
    subject: string
    threadContext?: Partial<ThreadContext>
  }
): EmailInvariant {
  const facts: InvariantFact[] = (extracted.facts ?? []).map((f) => ({
    content: f.content,
    confidence: clampConfidence(f.confidence),
    sourceQuote: f.sourceQuote ?? null,
  }))

  const actionItems: InvariantActionItem[] = (extracted.actionItems ?? []).map(
    (a) => ({
      description: a.description,
      assignee: a.assignee ?? null,
      dueDate: a.dueDate ?? null,
      priority: a.priority ?? "medium",
      status: a.status ?? "pending",
    })
  )

  const questions: InvariantQuestion[] = (extracted.questions ?? []).map(
    (q) => ({
      question: q.question,
      askedBy: q.askedBy ?? null,
      answered: q.answered ?? false,
      answer: q.answer ?? null,
    })
  )

  const decisions: InvariantDecision[] = (extracted.decisions ?? []).map(
    (d) => ({
      description: d.description,
      madeBy: d.madeBy ?? null,
      date: d.date ?? null,
      rationale: d.rationale ?? null,
    })
  )

  const context: InvariantContext = {
    topic: extracted.context?.topic ?? meta.subject,
    project: extracted.context?.project ?? null,
    urgency: extracted.context?.urgency ?? "medium",
    category: extracted.context?.category ?? "general",
  }

  const sentiment: InvariantSentiment = {
    overall: extracted.sentiment?.overall ?? "neutral",
    confidence: clampConfidence(extracted.sentiment?.confidence ?? 0.5),
    toneMarkers: extracted.sentiment?.toneMarkers ?? [],
  }

  const references: InvariantReference[] = (extracted.references ?? []).map(
    (r) => ({
      type: r.type ?? "other",
      value: r.value,
      label: r.label ?? null,
    })
  )

  const threadContext: ThreadContext = {
    position: meta.threadContext?.position ?? 1,
    totalMessages: meta.threadContext?.totalMessages ?? 1,
    isReply: meta.threadContext?.isReply ?? false,
    isForward: meta.threadContext?.isForward ?? false,
    previousInvariantId: meta.threadContext?.previousInvariantId ?? null,
  }

  return {
    id: randomUUID(),
    sourceEmailId: meta.emailId,
    extractedAt: new Date().toISOString(),
    modelUsed: "openrouter",
    confidence: clampConfidence(extracted.confidence ?? 0.5),
    subject: meta.subject,
    facts,
    actionItems,
    questions,
    decisions,
    context,
    sentiment,
    references,
    threadContext,
  }
}

function clampConfidence(value: number): number {
  return Math.max(0, Math.min(1, value))
}
