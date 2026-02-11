import { NextResponse } from "next/server"
import { getSlackUserId } from "@/lib/auth/slack-session"
import { deleteSlackTokens } from "@/lib/db/slack-tokens"

// ---------------------------------------------------------------------------
// POST /api/slack/disconnect — remove Slack connection
// ---------------------------------------------------------------------------

export async function POST() {
  try {
    const userId = await getSlackUserId()
    deleteSlackTokens(userId)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("POST /api/slack/disconnect error:", error)
    return NextResponse.json(
      { error: "Failed to disconnect Slack" },
      { status: 500 }
    )
  }
}
