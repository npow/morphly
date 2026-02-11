import { getDb } from "@/lib/db"
import type { SlackMessage, SlackUser } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowToMessage(row: Record<string, unknown>): SlackMessage {
  return {
    ts: row.ts as string,
    channelId: row.channel_id as string,
    userId: row.user_id as string,
    text: row.text as string,
    threadTs: (row.thread_ts as string) ?? null,
    replyCount: row.reply_count as number,
    isLinkShare: (row.is_link_share as number) === 1,
    isSystemMessage: (row.is_system_msg as number) === 1,
    subtype: (row.subtype as string) ?? null,
    attachments: JSON.parse((row.attachments as string) || "[]"),
    reactions: JSON.parse((row.reactions as string) || "[]"),
    editedTs: null,
  }
}

function rowToUser(row: Record<string, unknown>): SlackUser {
  return {
    id: row.id as string,
    teamId: row.team_id as string,
    name: row.name as string,
    realName: row.real_name as string,
    email: row.email as string,
    avatarUrl: row.avatar_url as string,
    isBot: (row.is_bot as number) === 1,
  }
}

// ---------------------------------------------------------------------------
// Message operations
// ---------------------------------------------------------------------------

export function saveSlackMessages(msgs: SlackMessage[]): void {
  const db = getDb()

  const insert = db.transaction(() => {
    const stmt = db.prepare(
      `INSERT OR REPLACE INTO slack_messages
        (channel_id, ts, user_id, text, thread_ts, reply_count, is_link_share, is_system_msg, subtype, attachments, reactions, raw_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    for (const msg of msgs) {
      stmt.run(
        msg.channelId,
        msg.ts,
        msg.userId,
        msg.text,
        msg.threadTs,
        msg.replyCount,
        msg.isLinkShare ? 1 : 0,
        msg.isSystemMessage ? 1 : 0,
        msg.subtype,
        JSON.stringify(msg.attachments),
        JSON.stringify(msg.reactions),
        JSON.stringify(msg)
      )
    }
  })

  insert()
}

export function getChannelMessages(
  channelId: string,
  limit: number,
  before?: string
): SlackMessage[] {
  const db = getDb()

  if (before) {
    const rows = db
      .prepare(
        `SELECT * FROM slack_messages
         WHERE channel_id = ? AND ts < ?
         ORDER BY ts DESC
         LIMIT ?`
      )
      .all(channelId, before, limit) as Record<string, unknown>[]
    return rows.map(rowToMessage)
  }

  const rows = db
    .prepare(
      `SELECT * FROM slack_messages
       WHERE channel_id = ?
       ORDER BY ts DESC
       LIMIT ?`
    )
    .all(channelId, limit) as Record<string, unknown>[]

  return rows.map(rowToMessage)
}

export function getMessagesForUser(
  userId: string,
  limit: number
): SlackMessage[] {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT * FROM slack_messages
       WHERE user_id = ?
       ORDER BY ts DESC
       LIMIT ?`
    )
    .all(userId, limit) as Record<string, unknown>[]

  return rows.map(rowToMessage)
}

// ---------------------------------------------------------------------------
// User operations
// ---------------------------------------------------------------------------

export function saveSlackUsers(users: SlackUser[]): void {
  const db = getDb()

  const insert = db.transaction(() => {
    const stmt = db.prepare(
      `INSERT OR REPLACE INTO slack_users
        (id, team_id, name, real_name, email, avatar_url, is_bot)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    for (const user of users) {
      stmt.run(
        user.id,
        user.teamId,
        user.name,
        user.realName,
        user.email,
        user.avatarUrl,
        user.isBot ? 1 : 0
      )
    }
  })

  insert()
}

export function getSlackUserByEmail(email: string): SlackUser | null {
  const db = getDb()

  const row = db
    .prepare("SELECT * FROM slack_users WHERE email = ? LIMIT 1")
    .get(email) as Record<string, unknown> | undefined

  if (!row) return null
  return rowToUser(row)
}

export function getAllSlackUsers(): SlackUser[] {
  const db = getDb()

  const rows = db
    .prepare("SELECT * FROM slack_users ORDER BY real_name ASC")
    .all() as Record<string, unknown>[]

  return rows.map(rowToUser)
}
