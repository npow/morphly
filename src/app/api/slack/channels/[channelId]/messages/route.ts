import { NextResponse } from "next/server"
import { getSlackAccessToken } from "@/lib/auth/slack-session"
import { createSlackClient, fetchChannelMessages } from "@/lib/slack/client"

// ---------------------------------------------------------------------------
// GET /api/slack/channels/[channelId]/messages
// ---------------------------------------------------------------------------

export async function GET(
  request: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const { channelId } = await params
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get("limit") ?? "50", 10)
    const cursor = searchParams.get("cursor") ?? undefined

    const accessToken = await getSlackAccessToken()
    const client = createSlackClient(accessToken)
    const result = await fetchChannelMessages(client, channelId, limit, cursor)
    return NextResponse.json({
      messages: result.messages,
      nextCursor: result.nextCursor ?? null,
    })
  } catch (error) {
    console.error("GET /api/slack/channels/[channelId]/messages error:", error)
    const message = error instanceof Error ? error.message : "Failed to fetch messages"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
