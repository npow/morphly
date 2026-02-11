import { NextResponse } from "next/server"
import type { EmailInvariant, StyleProfile } from "@/types"
import { NEUTRAL_PROFILE } from "@/lib/style/defaults"

// ---------------------------------------------------------------------------
// POST /api/render
// ---------------------------------------------------------------------------

interface RenderRequest {
  invariantId?: string
  invariant?: EmailInvariant
  targetContactId?: string
  profile?: StyleProfile
  options?: {
    format?: string
    adaptationLevel?: string
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as RenderRequest

    // We need either an invariant object directly, or an invariantId to look up
    if (!payload.invariant && !payload.invariantId) {
      return NextResponse.json(
        {
          error:
            "Either 'invariant' (full object) or 'invariantId' (to look up) is required",
        },
        { status: 400 }
      )
    }

    // Resolve the invariant
    let invariant: EmailInvariant | null = payload.invariant ?? null

    if (!invariant && payload.invariantId) {
      // Try to load from database
      try {
        const { getInvariant } = await import("@/lib/db/invariants")
        invariant = getInvariant(payload.invariantId)
      } catch {
        // Database not available
      }

      if (!invariant) {
        return NextResponse.json(
          {
            error: `Invariant '${payload.invariantId}' not found. Provide the full invariant object in the 'invariant' field instead.`,
          },
          { status: 404 }
        )
      }
    }

    if (!invariant) {
      return NextResponse.json(
        { error: "Could not resolve invariant data" },
        { status: 400 }
      )
    }

    // Resolve the style profile
    let profile: StyleProfile = payload.profile ?? NEUTRAL_PROFILE

    if (!payload.profile && payload.targetContactId) {
      try {
        const { getProfile } = await import("@/lib/db/profiles")
        const dbProfile = getProfile(payload.targetContactId)
        if (dbProfile) {
          profile = dbProfile
        }
      } catch {
        // Database not available, use default profile
      }
    }

    // Render via LLM
    try {
      const { renderEmail } = await import("@/lib/render/render")

      const result = await renderEmail(invariant, profile, {
        format: payload.options?.format,
        adaptationLevel: payload.options?.adaptationLevel,
      })

      return NextResponse.json({
        html: result.html,
        plainText: result.plainText,
        invariantId: invariant.id,
        targetContactId: payload.targetContactId ?? "unknown",
        renderedAt: new Date().toISOString(),
      })
    } catch (renderError) {
      console.error(
        "Rendering failed, falling back to mock:",
        renderError
      )
    }

    // Fallback: return invariant data as simple formatted output
    const mockHtml = buildFallbackHtml(invariant)
    const mockPlainText = buildFallbackPlainText(invariant)

    return NextResponse.json({
      html: mockHtml,
      plainText: mockPlainText,
      invariantId: invariant.id,
      targetContactId: payload.targetContactId ?? "unknown",
      renderedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error("POST /api/render error:", error)

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Failed to render email" },
      { status: 500 }
    )
  }
}

// ---------------------------------------------------------------------------
// Simple fallback rendering (no style adaptation — just structured output)
// ---------------------------------------------------------------------------

function buildFallbackHtml(invariant: EmailInvariant): string {
  const parts: string[] = []

  parts.push(`<p>Regarding: ${escapeHtml(invariant.subject)}</p>`)

  if (invariant.facts.length > 0) {
    parts.push("<p>Key points:</p>")
    parts.push("<ul>")
    for (const fact of invariant.facts) {
      parts.push(`<li>${escapeHtml(fact.content)}</li>`)
    }
    parts.push("</ul>")
  }

  if (invariant.actionItems.length > 0) {
    parts.push("<p><strong>Action Items:</strong></p>")
    parts.push("<ul>")
    for (const item of invariant.actionItems) {
      let line = escapeHtml(item.description)
      if (item.assignee) line += ` (assigned to: ${escapeHtml(item.assignee)})`
      if (item.dueDate) line += ` [due: ${item.dueDate}]`
      parts.push(`<li>${line}</li>`)
    }
    parts.push("</ul>")
  }

  if (invariant.questions.length > 0) {
    parts.push("<p><strong>Questions:</strong></p>")
    parts.push("<ul>")
    for (const q of invariant.questions) {
      parts.push(`<li>${escapeHtml(q.question)}</li>`)
    }
    parts.push("</ul>")
  }

  if (invariant.decisions.length > 0) {
    parts.push("<p><strong>Decisions:</strong></p>")
    parts.push("<ul>")
    for (const d of invariant.decisions) {
      parts.push(`<li>${escapeHtml(d.description)}</li>`)
    }
    parts.push("</ul>")
  }

  return parts.join("\n")
}

function buildFallbackPlainText(invariant: EmailInvariant): string {
  const parts: string[] = []

  parts.push(`Regarding: ${invariant.subject}`)
  parts.push("")

  if (invariant.facts.length > 0) {
    parts.push("Key points:")
    for (const fact of invariant.facts) {
      parts.push(`- ${fact.content}`)
    }
    parts.push("")
  }

  if (invariant.actionItems.length > 0) {
    parts.push("Action Items:")
    for (const item of invariant.actionItems) {
      let line = `- ${item.description}`
      if (item.assignee) line += ` (assigned to: ${item.assignee})`
      if (item.dueDate) line += ` [due: ${item.dueDate}]`
      parts.push(line)
    }
    parts.push("")
  }

  if (invariant.questions.length > 0) {
    parts.push("Questions:")
    for (const q of invariant.questions) {
      parts.push(`- ${q.question}`)
    }
    parts.push("")
  }

  if (invariant.decisions.length > 0) {
    parts.push("Decisions:")
    for (const d of invariant.decisions) {
      parts.push(`- ${d.description}`)
    }
    parts.push("")
  }

  return parts.join("\n").trim()
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}
