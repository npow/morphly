import { NextResponse } from "next/server"
import { getSlackAccessToken } from "@/lib/auth/slack-session"
import { createSlackClient, fetchChannels } from "@/lib/slack/client"

// ---------------------------------------------------------------------------
// GET /api/slack/channels
// ---------------------------------------------------------------------------

export async function GET() {
  try {
    const accessToken = await getSlackAccessToken()
    const client = createSlackClient(accessToken)
    const channels = await fetchChannels(client)
    return NextResponse.json({ channels })
  } catch (error) {
    console.error("GET /api/slack/channels error:", error)
    const message = error instanceof Error ? error.message : "Failed to fetch channels"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
