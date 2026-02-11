import { NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import { getAccessToken } from "@/lib/auth/session"
import { createGmailClient, sendMessage } from "@/lib/gmail/client"

// ---------------------------------------------------------------------------
// POST /api/gmail/send
// ---------------------------------------------------------------------------

interface SendRequest {
  to: string[]
  cc?: string[]
  subject: string
  body: string
  threadId?: string
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as SendRequest

    // Validate required fields
    if (!body.to || !Array.isArray(body.to) || body.to.length === 0) {
      return NextResponse.json(
        { error: "Field 'to' is required and must be a non-empty array of email addresses" },
        { status: 400 }
      )
    }

    if (!body.subject || typeof body.subject !== "string") {
      return NextResponse.json(
        { error: "Field 'subject' is required and must be a string" },
        { status: 400 }
      )
    }

    if (!body.body || typeof body.body !== "string") {
      return NextResponse.json(
        { error: "Field 'body' is required and must be a string" },
        { status: 400 }
      )
    }

    // Validate email format (basic check)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    for (const addr of body.to) {
      // Handle "Name <email>" format
      const emailMatch = addr.match(/<([^>]+)>/)
      const emailToCheck = emailMatch ? emailMatch[1] : addr
      if (!emailRegex.test(emailToCheck)) {
        return NextResponse.json(
          { error: `Invalid email address: ${addr}` },
          { status: 400 }
        )
      }
    }

    if (body.cc) {
      if (!Array.isArray(body.cc)) {
        return NextResponse.json(
          { error: "Field 'cc' must be an array of email addresses" },
          { status: 400 }
        )
      }
      for (const addr of body.cc) {
        const emailMatch = addr.match(/<([^>]+)>/)
        const emailToCheck = emailMatch ? emailMatch[1] : addr
        if (!emailRegex.test(emailToCheck)) {
          return NextResponse.json(
            { error: `Invalid CC email address: ${addr}` },
            { status: 400 }
          )
        }
      }
    }

    // Try real Gmail if authenticated
    const accessToken = await getAccessToken()
    if (accessToken) {
      try {
        const client = createGmailClient(accessToken)
        const result = await sendMessage(
          client,
          body.to,
          body.cc ?? [],
          body.subject,
          body.body,
          body.threadId
        )
        return NextResponse.json({
          success: true,
          messageId: result.id,
          threadId: result.threadId,
          source: "live" as const,
        })
      } catch (error) {
        console.error("Gmail send error:", error)
        return NextResponse.json(
          { error: "Failed to send message via Gmail" },
          { status: 500 }
        )
      }
    }

    // Mock fallback
    const messageId = `mock-${randomUUID()}`
    const threadId = body.threadId ?? `mock-thread-${randomUUID()}`

    return NextResponse.json({
      success: true,
      messageId,
      threadId,
      source: "mock" as const,
    })
  } catch (error) {
    console.error("POST /api/gmail/send error:", error)

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    )
  }
}
