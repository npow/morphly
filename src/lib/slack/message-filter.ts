import type { SlackMessage } from "@/types"

// ---------------------------------------------------------------------------
// Filter messages suitable for style analysis
// ---------------------------------------------------------------------------

const EXCLUDED_SUBTYPES = new Set([
  "bot_message",
  "file_share",
  "channel_join",
  "channel_leave",
  "channel_topic",
  "channel_purpose",
  "channel_name",
  "channel_archive",
  "channel_unarchive",
  "group_join",
  "group_leave",
  "group_topic",
  "group_purpose",
  "group_name",
  "group_archive",
  "group_unarchive",
])

/**
 * Filter Slack messages to only those useful for style analysis.
 * Excludes link shares, system messages, bot messages, and very short messages.
 */
export function filterForStyleAnalysis(messages: SlackMessage[]): SlackMessage[] {
  return messages.filter((msg) => {
    if (msg.isLinkShare) return false
    if (msg.isSystemMessage) return false
    if (msg.subtype && EXCLUDED_SUBTYPES.has(msg.subtype)) return false

    // Strip URLs and see what's left — if it's mostly a link share, skip it
    const textWithoutUrls = msg.text
      .replace(/<https?:\/\/[^|>]+(?:\|[^>]*)?>|https?:\/\/\S+/g, "")
      .trim()

    if (textWithoutUrls.length < 20) return false

    // Skip messages that are just unfurled link previews (attachment-heavy, little text)
    if (
      msg.attachments.length > 0 &&
      textWithoutUrls.length < 50
    ) return false

    return true
  })
}

// ---------------------------------------------------------------------------
// Convert Slack mrkdwn to plain text for analysis
// ---------------------------------------------------------------------------

/**
 * Convert Slack's mrkdwn format to plain text suitable for style analysis.
 */
export function slackMrkdwnToPlainText(text: string): string {
  return (
    text
      // User mentions: <@U123> → @mention
      .replace(/<@U\w+>/g, "@mention")
      // Channel mentions: <#C123|general> → #general
      .replace(/<#C\w+\|([^>]+)>/g, "#$1")
      // URLs with labels: <url|label> → label
      .replace(/<(https?:\/\/[^|>]+)\|([^>]+)>/g, "$2")
      // Bare URLs: <url> → url
      .replace(/<(https?:\/\/[^>]+)>/g, "$1")
      // Bold: *text* → text
      .replace(/\*([^*]+)\*/g, "$1")
      // Italic: _text_ → text
      .replace(/\b_([^_]+)_\b/g, "$1")
      // Strikethrough: ~text~ → text
      .replace(/~([^~]+)~/g, "$1")
      // Inline code: `code` → code
      .replace(/`([^`]+)`/g, "$1")
      // Code blocks: ```code``` → code
      .replace(/```[\s\S]*?```/g, (match) =>
        match.slice(3, -3).trim()
      )
      .trim()
  )
}
