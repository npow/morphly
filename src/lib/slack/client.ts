import { WebClient } from "@slack/web-api"
import type { SlackChannel, SlackMessage, SlackUser } from "@/types"

// ---------------------------------------------------------------------------
// Client factory
// ---------------------------------------------------------------------------

export function createSlackClient(accessToken: string): WebClient {
  return new WebClient(accessToken)
}

// ---------------------------------------------------------------------------
// Link share / system message detection
// ---------------------------------------------------------------------------

const SYSTEM_SUBTYPES = new Set([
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

export function isLinkShareMessage(text: string, subtype?: string | null): boolean {
  if (subtype && SYSTEM_SUBTYPES.has(subtype)) return false
  // URL-only message
  if (/^\s*<?https?:\/\/\S+>?\s*$/.test(text)) return true
  // Text with URLs stripped is very short
  const withoutUrls = text.replace(/<https?:\/\/[^>]+>/g, "").replace(/https?:\/\/\S+/g, "").trim()
  return withoutUrls.length < 10 && /https?:\/\//.test(text)
}

export function isSystemSubtype(subtype?: string | null): boolean {
  return !!subtype && SYSTEM_SUBTYPES.has(subtype)
}

// ---------------------------------------------------------------------------
// Channels
// ---------------------------------------------------------------------------

export async function fetchChannels(client: WebClient): Promise<SlackChannel[]> {
  const channels: SlackChannel[] = []
  let cursor: string | undefined

  do {
    const result = await client.conversations.list({
      types: "public_channel,private_channel,im,mpim",
      limit: 200,
      cursor,
      exclude_archived: true,
    })

    for (const ch of result.channels ?? []) {
      channels.push({
        id: ch.id ?? "",
        name: ch.name ?? ch.id ?? "",
        isPrivate: ch.is_private ?? false,
        isDm: ch.is_im ?? false,
        isGroupDm: ch.is_mpim ?? false,
        topic: (ch.topic as { value?: string })?.value ?? "",
        memberCount: ch.num_members ?? 0,
        lastMessageTs: "",
        lastMessagePreview: "",
        unreadCount: 0,
      })
    }

    cursor = result.response_metadata?.next_cursor || undefined
  } while (cursor)

  return channels
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

function parseMessage(msg: Record<string, unknown>, channelId: string): SlackMessage {
  const text = (msg.text as string) ?? ""
  const subtype = (msg.subtype as string) ?? null
  const rawAttachments = (msg.attachments as Array<Record<string, unknown>>) ?? []
  const rawReactions = (msg.reactions as Array<Record<string, unknown>>) ?? []

  return {
    ts: (msg.ts as string) ?? "",
    channelId,
    userId: (msg.user as string) ?? "",
    text,
    threadTs: (msg.thread_ts as string) ?? null,
    replyCount: (msg.reply_count as number) ?? 0,
    isLinkShare: isLinkShareMessage(text, subtype),
    isSystemMessage: isSystemSubtype(subtype),
    subtype,
    attachments: rawAttachments.map((a) => ({
      title: (a.title as string) ?? "",
      text: (a.text as string) ?? "",
      imageUrl: (a.image_url as string) ?? null,
      fallback: (a.fallback as string) ?? "",
    })),
    reactions: rawReactions.map((r) => ({
      name: (r.name as string) ?? "",
      count: (r.count as number) ?? 0,
      users: ((r.users as string[]) ?? []),
    })),
    editedTs: (msg.edited as { ts?: string })?.ts ?? null,
  }
}

export async function fetchChannelMessages(
  client: WebClient,
  channelId: string,
  limit = 50,
  cursor?: string
): Promise<{ messages: SlackMessage[]; nextCursor?: string }> {
  const result = await client.conversations.history({
    channel: channelId,
    limit,
    cursor,
  })

  const messages = (result.messages ?? []).map((msg) =>
    parseMessage(msg as unknown as Record<string, unknown>, channelId)
  )

  return {
    messages,
    nextCursor: result.response_metadata?.next_cursor || undefined,
  }
}

// ---------------------------------------------------------------------------
// Thread replies
// ---------------------------------------------------------------------------

export async function fetchThreadReplies(
  client: WebClient,
  channelId: string,
  threadTs: string
): Promise<SlackMessage[]> {
  const result = await client.conversations.replies({
    channel: channelId,
    ts: threadTs,
    limit: 200,
  })

  return (result.messages ?? []).map((msg) =>
    parseMessage(msg as unknown as Record<string, unknown>, channelId)
  )
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function fetchUsers(client: WebClient): Promise<SlackUser[]> {
  const users: SlackUser[] = []
  let cursor: string | undefined

  do {
    const result = await client.users.list({
      limit: 200,
      cursor,
    })

    for (const member of result.members ?? []) {
      if (member.deleted) continue
      users.push({
        id: member.id ?? "",
        teamId: member.team_id ?? "",
        name: member.name ?? "",
        realName: member.real_name ?? member.name ?? "",
        email: member.profile?.email ?? "",
        avatarUrl: member.profile?.image_72 ?? "",
        isBot: member.is_bot ?? false,
      })
    }

    cursor = result.response_metadata?.next_cursor || undefined
  } while (cursor)

  return users
}
