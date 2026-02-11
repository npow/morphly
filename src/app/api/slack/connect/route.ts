import { NextResponse } from "next/server"
import { getSlackUserId } from "@/lib/auth/slack-session"

// ---------------------------------------------------------------------------
// GET /api/slack/connect — initiate Slack OAuth
// ---------------------------------------------------------------------------

export async function GET() {
  try {
    const clientId = process.env.SLACK_CLIENT_ID
    if (!clientId) {
      return NextResponse.json(
        { error: "Slack client ID not configured" },
        { status: 500 }
      )
    }

    const userId = await getSlackUserId()

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:4001"
    const redirectUri = `${baseUrl}/api/slack/callback`

    const userScopes = [
      "channels:history",
      "groups:history",
      "im:history",
      "mpim:history",
      "users:read",
      "users:read.email",
      "channels:read",
      "groups:read",
      "im:read",
      "mpim:read",
    ].join(",")

    const state = Buffer.from(
      JSON.stringify({ userId, ts: Date.now() })
    )
      .toString("base64url")

    const url = new URL("https://slack.com/oauth/v2/authorize")
    url.searchParams.set("client_id", clientId)
    url.searchParams.set("user_scope", userScopes)
    url.searchParams.set("redirect_uri", redirectUri)
    url.searchParams.set("state", state)

    return NextResponse.redirect(url.toString())
  } catch (error) {
    console.error("GET /api/slack/connect error:", error)
    return NextResponse.json(
      { error: "Failed to initiate Slack OAuth" },
      { status: 500 }
    )
  }
}
