import { NextResponse } from "next/server"
import { saveSlackTokens } from "@/lib/db/slack-tokens"

// ---------------------------------------------------------------------------
// GET /api/slack/callback — handle Slack OAuth callback
// ---------------------------------------------------------------------------

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get("code")
    const stateParam = searchParams.get("state")
    const error = searchParams.get("error")

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:4001"

    if (error) {
      console.error("Slack OAuth error:", error)
      return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
    }

    if (!code || !stateParam) {
      return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
    }

    // Decode state to get user ID
    let userId: string
    try {
      const state = JSON.parse(Buffer.from(stateParam, "base64url").toString())
      // Support both old format (email) and new format (userId)
      userId = state.userId ?? state.email ?? "local"
    } catch {
      return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
    }

    // Exchange code for tokens
    const clientId = process.env.SLACK_CLIENT_ID
    const clientSecret = process.env.SLACK_CLIENT_SECRET
    if (!clientId || !clientSecret) {
      return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
    }

    const redirectUri = `${baseUrl}/api/slack/callback`

    const tokenResponse = await fetch("https://slack.com/api/oauth.v2.access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    })

    const tokenData = await tokenResponse.json()

    if (!tokenData.ok) {
      console.error("Slack token exchange failed:", tokenData.error)
      return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
    }

    // For user token scopes, the access token is in authed_user
    const authedUser = tokenData.authed_user
    if (!authedUser?.access_token) {
      console.error("No user access token in Slack response")
      return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
    }

    saveSlackTokens({
      userId,
      accessToken: authedUser.access_token,
      teamId: tokenData.team?.id ?? "",
      teamName: tokenData.team?.name ?? "",
      botUserId: tokenData.bot_user_id ?? null,
      authedUserId: authedUser.id ?? "",
      scope: authedUser.scope ?? "",
    })

    return NextResponse.redirect(`${baseUrl}/settings?slack=connected`)
  } catch (error) {
    console.error("GET /api/slack/callback error:", error)
    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:4001"
    return NextResponse.redirect(`${baseUrl}/settings?slack=error`)
  }
}
