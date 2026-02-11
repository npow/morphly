import { NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import type { EmailInvariant } from "@/types"

// ---------------------------------------------------------------------------
// POST /api/invariant/extract
// ---------------------------------------------------------------------------

interface ExtractRequest {
  emailId?: string
  body: string
  subject: string
  from: string
  to: string[]
  threadContext?: {
    position?: number
    totalMessages?: number
    isReply?: boolean
    isForward?: boolean
    previousInvariantId?: string | null
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ExtractRequest

    // Validate required fields
    if (!payload.body || typeof payload.body !== "string") {
      return NextResponse.json(
        { error: "Field 'body' is required and must be a string" },
        { status: 400 }
      )
    }

    if (!payload.subject || typeof payload.subject !== "string") {
      return NextResponse.json(
        { error: "Field 'subject' is required and must be a string" },
        { status: 400 }
      )
    }

    if (!payload.from || typeof payload.from !== "string") {
      return NextResponse.json(
        { error: "Field 'from' is required and must be a string" },
        { status: 400 }
      )
    }

    if (!payload.to || !Array.isArray(payload.to)) {
      return NextResponse.json(
        { error: "Field 'to' is required and must be an array" },
        { status: 400 }
      )
    }

    // Extract invariants via LLM
    try {
      const { extractInvariants } = await import(
        "@/lib/invariant/extract"
      )

      const invariant = await extractInvariants(payload.body, {
        emailId: payload.emailId,
        subject: payload.subject,
        from: payload.from,
        to: payload.to,
        threadContext: payload.threadContext,
      })

      return NextResponse.json(invariant)
    } catch (extractionError) {
      console.error(
        "Invariant extraction failed, falling back to mock:",
        extractionError
      )
    }

    // Fallback if LLM is unavailable
    const mockInvariant = buildMockInvariant(payload)
    return NextResponse.json(mockInvariant)
  } catch (error) {
    console.error("POST /api/invariant/extract error:", error)

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Failed to extract invariants" },
      { status: 500 }
    )
  }
}

// ---------------------------------------------------------------------------
// Mock invariant builder
// ---------------------------------------------------------------------------

function buildMockInvariant(payload: ExtractRequest): EmailInvariant {
  return {
    id: randomUUID(),
    sourceEmailId: payload.emailId ?? randomUUID(),
    extractedAt: new Date().toISOString(),
    modelUsed: "mock",
    confidence: 0.85,
    subject: payload.subject,
    facts: [
      {
        content:
          "This is a mock extraction. In production, Gemini would analyze the email and extract structured facts.",
        confidence: 0.9,
        sourceQuote: null,
      },
      {
        content: `Email is from ${payload.from} regarding "${payload.subject}"`,
        confidence: 1.0,
        sourceQuote: null,
      },
    ],
    actionItems: [
      {
        description:
          "Set up GEMINI_API_KEY environment variable for real extraction",
        assignee: null,
        dueDate: null,
        priority: "medium",
        status: "pending",
      },
    ],
    questions: [
      {
        question:
          "Would you like to enable real invariant extraction?",
        askedBy: "Morphly",
        answered: false,
        answer: null,
      },
    ],
    decisions: [],
    context: {
      topic: payload.subject,
      project: null,
      urgency: "medium",
      category: "general",
    },
    sentiment: {
      overall: "neutral",
      confidence: 0.7,
      toneMarkers: ["informational"],
    },
    references: [],
    threadContext: {
      position: payload.threadContext?.position ?? 1,
      totalMessages: payload.threadContext?.totalMessages ?? 1,
      isReply: payload.threadContext?.isReply ?? false,
      isForward: payload.threadContext?.isForward ?? false,
      previousInvariantId:
        payload.threadContext?.previousInvariantId ?? null,
    },
  }
}
