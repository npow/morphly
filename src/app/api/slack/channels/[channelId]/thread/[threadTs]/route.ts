import { NextResponse } from "next/server"
import { getSlackAccessToken } from "@/lib/auth/slack-session"
import { createSlackClient, fetchThreadReplies } from "@/lib/slack/client"

// ---------------------------------------------------------------------------
// GET /api/slack/channels/[channelId]/thread/[threadTs]
// ---------------------------------------------------------------------------

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ channelId: string; threadTs: string }> }
) {
  try {
    const { channelId, threadTs } = await params

    const accessToken = await getSlackAccessToken()
    const client = createSlackClient(accessToken)
    const messages = await fetchThreadReplies(client, channelId, threadTs)
    return NextResponse.json({ messages })
  } catch (error) {
    console.error("GET /api/slack/thread error:", error)
    const message = error instanceof Error ? error.message : "Failed to fetch thread"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
