import { getDb } from "@/lib/db"
import type { GmailMessage, GmailThread } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowToMessage(row: Record<string, unknown>): GmailMessage {
  return {
    id: row.id as string,
    threadId: row.thread_id as string,
    labelIds: JSON.parse((row.label_ids as string) || "[]"),
    from: row.from_address as string,
    to: JSON.parse((row.to_addresses as string) || "[]"),
    cc: JSON.parse((row.cc_addresses as string) || "[]"),
    subject: row.subject as string,
    snippet: row.snippet as string,
    body: row.body as string,
    date: row.date as string,
    isRead: (row.is_read as number) === 1,
  }
}

// ---------------------------------------------------------------------------
// Message operations
// ---------------------------------------------------------------------------

export function saveMessage(msg: GmailMessage): void {
  const db = getDb()

  // Parse the from field to extract name and address
  const fromMatch = msg.from.match(/^(.+?)\s*<(.+?)>$/)
  const fromName = fromMatch ? fromMatch[1].trim() : ""
  const fromAddress = fromMatch ? fromMatch[2].trim() : msg.from

  db.prepare(
    `INSERT OR REPLACE INTO gmail_messages
      (id, thread_id, label_ids, from_address, from_name, to_addresses,
       cc_addresses, subject, snippet, body, date, is_read, raw_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    msg.id,
    msg.threadId,
    JSON.stringify(msg.labelIds),
    fromAddress,
    fromName,
    JSON.stringify(msg.to),
    JSON.stringify(msg.cc),
    msg.subject,
    msg.snippet,
    msg.body,
    msg.date,
    msg.isRead ? 1 : 0,
    JSON.stringify(msg)
  )
}

export function saveMessages(msgs: GmailMessage[]): void {
  const db = getDb()

  const insert = db.transaction(() => {
    for (const msg of msgs) {
      saveMessage(msg)
    }
  })

  insert()
}

export function getMessage(id: string): GmailMessage | null {
  const db = getDb()

  const row = db
    .prepare("SELECT * FROM gmail_messages WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined

  if (!row) return null
  return rowToMessage(row)
}

export function getThread(threadId: string): GmailThread | null {
  const db = getDb()

  // Get thread metadata
  const threadRow = db
    .prepare("SELECT * FROM gmail_threads WHERE id = ?")
    .get(threadId) as Record<string, unknown> | undefined

  // Get all messages in the thread
  const messageRows = db
    .prepare(
      "SELECT * FROM gmail_messages WHERE thread_id = ? ORDER BY date ASC"
    )
    .all(threadId) as Record<string, unknown>[]

  if (!threadRow && messageRows.length === 0) return null

  const messages = messageRows.map(rowToMessage)

  // If we have a thread row, use its metadata; otherwise derive from messages
  if (threadRow) {
    return {
      id: threadRow.id as string,
      messages,
      subject: threadRow.subject as string,
      snippet: threadRow.snippet as string,
      lastMessageDate: threadRow.last_message_date as string,
    }
  }

  // Derive thread info from messages
  const lastMessage = messages[messages.length - 1]
  return {
    id: threadId,
    messages,
    subject: messages[0]?.subject ?? "",
    snippet: lastMessage?.snippet ?? "",
    lastMessageDate: lastMessage?.date ?? "",
  }
}

export function getInboxMessages(limit: number, offset: number): GmailMessage[] {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT * FROM gmail_messages
       WHERE label_ids LIKE '%"INBOX"%'
       ORDER BY date DESC
       LIMIT ? OFFSET ?`
    )
    .all(limit, offset) as Record<string, unknown>[]

  return rows.map(rowToMessage)
}

export function getInboxCount(): number {
  const db = getDb()

  const row = db
    .prepare(
      `SELECT COUNT(*) as count FROM gmail_messages
       WHERE label_ids LIKE '%"INBOX"%'`
    )
    .get() as { count: number }

  return row.count
}

export function markRead(messageId: string): void {
  const db = getDb()

  db.prepare("UPDATE gmail_messages SET is_read = 1 WHERE id = ?").run(
    messageId
  )
}

export function searchMessages(
  query: string,
  limit: number
): GmailMessage[] {
  const db = getDb()
  const pattern = `%${query}%`

  const rows = db
    .prepare(
      `SELECT * FROM gmail_messages
       WHERE subject LIKE ? OR body LIKE ? OR from_address LIKE ? OR from_name LIKE ?
       ORDER BY date DESC
       LIMIT ?`
    )
    .all(pattern, pattern, pattern, pattern, limit) as Record<string, unknown>[]

  return rows.map(rowToMessage)
}
