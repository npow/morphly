import { getDb } from "@/lib/db"
import type { SlackTokens } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowToTokens(row: Record<string, unknown>): SlackTokens {
  return {
    userId: row.user_id as string,
    accessToken: row.access_token as string,
    teamId: row.team_id as string,
    teamName: row.team_name as string,
    botUserId: (row.bot_user_id as string) ?? null,
    authedUserId: row.authed_user_id as string,
    scope: row.scope as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export function getSlackTokens(userId: string): SlackTokens | null {
  const db = getDb()

  const row = db
    .prepare("SELECT * FROM slack_tokens WHERE user_id = ?")
    .get(userId) as Record<string, unknown> | undefined

  if (!row) return null
  return rowToTokens(row)
}

export function saveSlackTokens(tokens: {
  userId: string
  accessToken: string
  teamId: string
  teamName: string
  botUserId?: string | null
  authedUserId: string
  scope: string
}): SlackTokens {
  const db = getDb()

  db.prepare(
    `INSERT OR REPLACE INTO slack_tokens
      (user_id, access_token, team_id, team_name, bot_user_id, authed_user_id, scope, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  ).run(
    tokens.userId,
    tokens.accessToken,
    tokens.teamId,
    tokens.teamName,
    tokens.botUserId ?? null,
    tokens.authedUserId,
    tokens.scope
  )

  return getSlackTokens(tokens.userId)!
}

export function deleteSlackTokens(userId: string): void {
  const db = getDb()
  db.prepare("DELETE FROM slack_tokens WHERE user_id = ?").run(userId)
}
