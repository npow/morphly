import { NextResponse } from "next/server"
import { getSlackUserId } from "@/lib/auth/slack-session"
import { getSlackTokens } from "@/lib/db/slack-tokens"

// ---------------------------------------------------------------------------
// GET /api/slack/status — check Slack connection status
// ---------------------------------------------------------------------------

export async function GET() {
  try {
    // Check env-based token first
    if (process.env.SLACK_USER_TOKEN) {
      return NextResponse.json({
        connected: true,
        teamName: "Workspace (via token)",
      })
    }

    const userId = await getSlackUserId()
    const tokens = getSlackTokens(userId)

    return NextResponse.json({
      connected: tokens !== null,
      teamName: tokens?.teamName ?? null,
    })
  } catch (error) {
    console.error("GET /api/slack/status error:", error)
    return NextResponse.json({ connected: false, teamName: null })
  }
}
