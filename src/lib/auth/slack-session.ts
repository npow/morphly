import { auth } from "@/auth"
import { getSlackTokens } from "@/lib/db/slack-tokens"

/** Default user ID when no Google session is available */
const LOCAL_USER_ID = "local"

/**
 * Get the user ID for Slack token storage.
 * Uses Google session email if available, otherwise "local".
 */
export async function getSlackUserId(): Promise<string> {
  try {
    const session = await auth()
    return session?.user?.email ?? LOCAL_USER_ID
  } catch {
    return LOCAL_USER_ID
  }
}

/**
 * Get the Slack access token for the current user.
 * Checks: 1) env var SLACK_USER_TOKEN, 2) DB-stored OAuth token.
 * Throws if no token is available.
 */
export async function getSlackAccessToken(): Promise<string> {
  if (process.env.SLACK_USER_TOKEN) {
    return process.env.SLACK_USER_TOKEN
  }

  const userId = await getSlackUserId()
  const tokens = getSlackTokens(userId)
  if (!tokens?.accessToken) {
    throw new Error("Slack not connected. Go to Settings to connect your Slack workspace.")
  }
  return tokens.accessToken
}
