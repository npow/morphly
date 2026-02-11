import { NextResponse } from "next/server"
import { getSlackAccessToken } from "@/lib/auth/slack-session"
import { createSlackClient, fetchUsers } from "@/lib/slack/client"

// ---------------------------------------------------------------------------
// GET /api/slack/users
// ---------------------------------------------------------------------------

export async function GET() {
  try {
    const accessToken = await getSlackAccessToken()
    const client = createSlackClient(accessToken)
    const users = await fetchUsers(client)
    return NextResponse.json({ users })
  } catch (error) {
    console.error("GET /api/slack/users error:", error)
    const message = error instanceof Error ? error.message : "Failed to fetch users"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
