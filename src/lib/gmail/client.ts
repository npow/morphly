import { google, gmail_v1 } from "googleapis"
import type { GmailMessage, GmailThread } from "@/types"

// ---------------------------------------------------------------------------
// Client factory
// ---------------------------------------------------------------------------

export function createGmailClient(accessToken: string): gmail_v1.Gmail {
  const auth = new google.auth.OAuth2()
  auth.setCredentials({ access_token: accessToken })
  return google.gmail({ version: "v1", auth })
}

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

export async function fetchInbox(
  client: gmail_v1.Gmail,
  maxResults = 20,
  pageToken?: string
): Promise<{ messages: GmailMessage[]; nextPageToken?: string }> {
  const listResponse = await client.users.messages.list({
    userId: "me",
    maxResults,
    pageToken,
    labelIds: ["INBOX"],
  })

  const messageIds = listResponse.data.messages ?? []
  const nextPageToken = listResponse.data.nextPageToken ?? undefined

  if (messageIds.length === 0) {
    return { messages: [], nextPageToken }
  }

  // Fetch full message details in parallel (batched)
  const messages = await Promise.all(
    messageIds.map(async (msg) => {
      const full = await client.users.messages.get({
        userId: "me",
        id: msg.id!,
        format: "full",
      })
      return parseGmailMessage(full.data)
    })
  )

  return { messages, nextPageToken }
}

// ---------------------------------------------------------------------------
// Thread
// ---------------------------------------------------------------------------

export async function fetchThread(
  client: gmail_v1.Gmail,
  threadId: string
): Promise<GmailThread> {
  const response = await client.users.threads.get({
    userId: "me",
    id: threadId,
    format: "full",
  })

  const rawMessages = response.data.messages ?? []
  const messages = rawMessages.map(parseGmailMessage)

  const lastMessage = messages[messages.length - 1]

  return {
    id: threadId,
    messages,
    subject: messages[0]?.subject ?? "",
    snippet: response.data.snippet ?? "",
    lastMessageDate: lastMessage?.date ?? "",
  }
}

// ---------------------------------------------------------------------------
// Single message
// ---------------------------------------------------------------------------

export async function fetchMessage(
  client: gmail_v1.Gmail,
  messageId: string
): Promise<GmailMessage> {
  const response = await client.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  })

  return parseGmailMessage(response.data)
}

// ---------------------------------------------------------------------------
// Send
// ---------------------------------------------------------------------------

export async function sendMessage(
  client: gmail_v1.Gmail,
  to: string[],
  cc: string[],
  subject: string,
  htmlBody: string,
  threadId?: string
): Promise<{ id: string; threadId: string }> {
  const toHeader = to.join(", ")
  const ccHeader = cc.length > 0 ? `Cc: ${cc.join(", ")}\r\n` : ""

  const rawMessage = [
    `To: ${toHeader}\r\n`,
    ccHeader,
    `Subject: ${subject}\r\n`,
    "Content-Type: text/html; charset=utf-8\r\n",
    "MIME-Version: 1.0\r\n",
    "\r\n",
    htmlBody,
  ].join("")

  const encodedMessage = Buffer.from(rawMessage)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")

  const response = await client.users.messages.send({
    userId: "me",
    requestBody: {
      raw: encodedMessage,
      threadId: threadId ?? undefined,
    },
  })

  return {
    id: response.data.id!,
    threadId: response.data.threadId!,
  }
}

// ---------------------------------------------------------------------------
// Message parsing
// ---------------------------------------------------------------------------

export function parseGmailMessage(raw: gmail_v1.Schema$Message): GmailMessage {
  const headers = raw.payload?.headers ?? []

  const getHeader = (name: string): string => {
    const header = headers.find(
      (h) => h.name?.toLowerCase() === name.toLowerCase()
    )
    return header?.value ?? ""
  }

  const from = getHeader("From")
  const toRaw = getHeader("To")
  const ccRaw = getHeader("Cc")
  const subject = getHeader("Subject")
  const dateStr = getHeader("Date")

  // Parse comma-separated address lists
  const to = toRaw ? parseAddressList(toRaw) : []
  const cc = ccRaw ? parseAddressList(ccRaw) : []

  // Extract body from message parts
  const body = extractBody(raw.payload ?? {})

  const labelIds = raw.labelIds ?? []
  const isRead = !labelIds.includes("UNREAD")

  return {
    id: raw.id ?? "",
    threadId: raw.threadId ?? "",
    labelIds,
    from,
    to,
    cc,
    subject,
    snippet: raw.snippet ?? "",
    body,
    date: dateStr,
    isRead,
  }
}

// ---------------------------------------------------------------------------
// Body extraction
// ---------------------------------------------------------------------------

function extractBody(payload: gmail_v1.Schema$MessagePart): string {
  // Direct body on the payload (simple messages)
  if (payload.body?.data) {
    const decoded = decodeBase64Url(payload.body.data)
    if (payload.mimeType === "text/html") {
      return decoded
    }
    if (payload.mimeType === "text/plain") {
      return decoded
    }
  }

  // Multipart message — recurse through parts
  const parts = payload.parts ?? []

  // Prefer text/html, fall back to text/plain
  let htmlBody = ""
  let plainBody = ""

  for (const part of parts) {
    if (part.mimeType === "text/html" && part.body?.data) {
      htmlBody = decodeBase64Url(part.body.data)
    } else if (part.mimeType === "text/plain" && part.body?.data) {
      plainBody = decodeBase64Url(part.body.data)
    } else if (
      part.mimeType?.startsWith("multipart/") &&
      part.parts
    ) {
      // Nested multipart (e.g., multipart/alternative inside multipart/mixed)
      const nested = extractBody(part)
      if (nested) {
        if (!htmlBody && part.mimeType === "multipart/alternative") {
          htmlBody = nested
        } else if (!plainBody) {
          plainBody = nested
        }
        // If we found HTML in a nested part, prefer it
        if (!htmlBody) htmlBody = nested
      }
    }
  }

  return htmlBody || plainBody
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function decodeBase64Url(encoded: string): string {
  // Gmail uses URL-safe base64 (no padding, + replaced with -, / with _)
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/")
  return Buffer.from(base64, "base64").toString("utf-8")
}

export function stripHtmlToPlainText(html: string): string {
  return html
    // Remove style and script tags and their content
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    // Replace <br> and block-level closing tags with newlines
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6]|li|tr|blockquote)>/gi, "\n")
    // Replace <li> with a bullet
    .replace(/<li[^>]*>/gi, "- ")
    // Remove all remaining HTML tags
    .replace(/<[^>]+>/g, "")
    // Decode common HTML entities
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) =>
      String.fromCharCode(parseInt(code, 10))
    )
    // Collapse multiple blank lines
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function stripQuotedReplies(text: string): string {
  const lines = text.split("\n")
  const resultLines: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Detect "On <date>, <name> wrote:" pattern (common in Gmail)
    if (/^On .+ wrote:$/i.test(line.trim())) {
      break
    }

    // Detect "---------- Forwarded message ----------" pattern
    if (/^-{5,}\s*Forwarded message\s*-{5,}$/i.test(line.trim())) {
      break
    }

    // Detect "---Original Message---" or similar separators
    if (/^-{3,}\s*Original Message\s*-{3,}$/i.test(line.trim())) {
      break
    }

    // Detect "From: <email>" as start of quoted section
    if (/^From:\s+\S+@\S+/i.test(line.trim()) && i > 0) {
      // Check if previous line is a separator
      const prevLine = lines[i - 1]?.trim() ?? ""
      if (prevLine === "" || /^-{3,}$/.test(prevLine)) {
        // Remove the separator line too
        if (/^-{3,}$/.test(prevLine) && resultLines.length > 0) {
          resultLines.pop()
        }
        break
      }
    }

    // Skip lines that start with ">" (quoted content)
    if (/^>+\s?/.test(line)) {
      continue
    }

    resultLines.push(line)
  }

  return resultLines.join("\n").trim()
}

function parseAddressList(raw: string): string[] {
  // Split on commas, but respect quoted strings and angle brackets
  const addresses: string[] = []
  let current = ""
  let inQuotes = false
  let inBrackets = false

  for (const char of raw) {
    if (char === '"') {
      inQuotes = !inQuotes
      current += char
    } else if (char === "<") {
      inBrackets = true
      current += char
    } else if (char === ">") {
      inBrackets = false
      current += char
    } else if (char === "," && !inQuotes && !inBrackets) {
      const trimmed = current.trim()
      if (trimmed) addresses.push(trimmed)
      current = ""
    } else {
      current += char
    }
  }

  const trimmed = current.trim()
  if (trimmed) addresses.push(trimmed)

  return addresses
}
