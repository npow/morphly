import { NextResponse } from "next/server"
import { getSlackAccessToken } from "@/lib/auth/slack-session"
import {
  createSlackClient,
  fetchUsers,
  fetchChannels,
  fetchChannelMessages,
} from "@/lib/slack/client"
import {
  filterForStyleAnalysis,
  slackMrkdwnToPlainText,
} from "@/lib/slack/message-filter"
import { analyzeMessages } from "@/lib/style/analyzer"
import { upsertProfile } from "@/lib/db/profiles"
import { searchMessages as searchGmailMessages } from "@/lib/db/gmail"
import { stripHtmlToPlainText } from "@/lib/gmail/client"
import {
  getContact,
  getContactByEmail,
  createContact,
  updateContact,
} from "@/lib/db/contacts"
import type { SlackMessage, SlackUser } from "@/types"

// ---------------------------------------------------------------------------
// Match Slack users → contacts, auto-creating contacts for new users
// ---------------------------------------------------------------------------

function matchAndCreateContacts(
  slackUsers: SlackUser[]
): Map<string, string> {
  const matched = new Map<string, string>()

  for (const user of slackUsers) {
    if (!user.email || user.isBot) continue

    // Try to find existing contact by email
    let contact = getContactByEmail(user.email)

    // Auto-create contact if none exists
    if (!contact) {
      contact = createContact({
        displayName: user.realName || user.name,
        identities: {
          email: [user.email],
          slack: [`@${user.name}`],
        },
        relationship: "colleague",
      })
    } else {
      // Add Slack identity if missing
      const slackHandle = `@${user.name}`
      if (!contact.identities.slack.includes(slackHandle)) {
        updateContact(contact.id, {
          identities: {
            slack: [...contact.identities.slack, slackHandle],
          },
        })
      }
    }

    matched.set(user.id, contact.id)
  }

  return matched
}

// ---------------------------------------------------------------------------
// POST /api/slack/sync-profiles
// ---------------------------------------------------------------------------

export async function POST() {
  try {
    const accessToken = await getSlackAccessToken()
    const client = createSlackClient(accessToken)

    // 1. Fetch Slack users → match/create contacts
    const slackUsers = await fetchUsers(client)
    const nonBotUsers = slackUsers.filter((u) => !u.isBot && u.email)
    const matchedContacts = matchAndCreateContacts(nonBotUsers)

    if (matchedContacts.size === 0) {
      return NextResponse.json({
        matched: 0,
        contactsCreated: 0,
        profilesUpdated: 0,
        details: [],
      })
    }

    // 2. Fetch channels
    const channels = await fetchChannels(client)

    // 3. For each matched contact, gather Slack messages across channels
    const slackMessagesByUser = new Map<string, SlackMessage[]>()

    for (const channel of channels) {
      // Basic rate limiting to avoid Slack 429s
      await new Promise((resolve) => setTimeout(resolve, 100))

      try {
        const result = await fetchChannelMessages(client, channel.id, 100)
        for (const msg of result.messages) {
          if (!matchedContacts.has(msg.userId)) continue
          const existing = slackMessagesByUser.get(msg.userId) ?? []
          existing.push(msg)
          slackMessagesByUser.set(msg.userId, existing)
        }
      } catch {
        // Skip channels that fail (e.g. no access)
        continue
      }
    }

    // 4. For each matched contact, run style analysis on combined messages
    const details: Array<{
      contactId: string
      contactName: string
      slackMessages: number
      emailMessages: number
      source: string
    }> = []

    for (const [slackUserId, contactId] of matchedContacts) {
      const contact = getContact(contactId)
      if (!contact) continue

      // Gather and filter Slack messages
      const rawSlackMsgs = slackMessagesByUser.get(slackUserId) ?? []
      const filteredSlackMsgs = filterForStyleAnalysis(rawSlackMsgs)
      const slackTexts = filteredSlackMsgs.map((m) =>
        slackMrkdwnToPlainText(m.text)
      )

      // Also gather Gmail messages for same contact
      const email = contact.identities.email[0]
      const gmailMsgs = email ? searchGmailMessages(email, 100) : []
      const emailTexts = gmailMsgs.map((m) => stripHtmlToPlainText(m.body))

      // Combine all messages
      const allTexts = [...slackTexts, ...emailTexts]
      if (allTexts.length === 0) {
        console.log(`[sync] ${contact.displayName}: 0 messages after filtering, skipping`)
        continue
      }

      console.log(`[sync] ${contact.displayName}: analyzing ${slackTexts.length} slack + ${emailTexts.length} email msgs`)

      // Analyze
      let analysis: Awaited<ReturnType<typeof analyzeMessages>>
      try {
        analysis = await analyzeMessages(allTexts)
      } catch (err) {
        console.error(`[sync] ${contact.displayName}: analysis failed:`, err)
        continue
      }

      // Determine source
      let source = "auto"
      if (slackTexts.length > 0 && emailTexts.length > 0) {
        source = "email+slack"
      } else if (slackTexts.length > 0) {
        source = "slack"
      } else {
        source = "email"
      }

      // Upsert profile
      upsertProfile(contactId, {
        source,
        confidence: Math.min(0.95, 0.5 + allTexts.length * 0.005),
        dataPoints: allTexts.length,
        dimensions: {
          analyticalThinking: analysis.analyticalThinking ?? 0.5,
          clout: analysis.clout ?? 0.5,
          authenticity: analysis.authenticity ?? 0.5,
          emotionalTone: analysis.emotionalTone ?? 0.5,
          formality: analysis.formality ?? 0.5,
          conciseness: analysis.conciseness ?? 0.5,
        },
        patterns: {
          greetingStyle: analysis.greetingStyle ?? "",
          signoffStyle: analysis.signoffStyle ?? "",
          preferredFormat: analysis.preferredFormat ?? "plain",
          usesHeadings: analysis.usesHeadings ?? false,
          usesBulletPoints: analysis.usesBulletPoints ?? false,
          usesNumberedLists: analysis.usesNumberedLists ?? false,
          usesTables: analysis.usesTables ?? false,
          averageSentenceLength: analysis.averageSentenceLength ?? 0,
          averageMessageLength: analysis.averageMessageLength ?? 0,
          typicalResponseTime: analysis.typicalResponseTime ?? 0,
        },
      })

      details.push({
        contactId,
        contactName: contact.displayName,
        slackMessages: slackTexts.length,
        emailMessages: emailTexts.length,
        source,
      })
    }

    return NextResponse.json({
      matched: matchedContacts.size,
      profilesUpdated: details.length,
      details,
    })
  } catch (error) {
    console.error("POST /api/slack/sync-profiles error:", error)
    const message = error instanceof Error ? error.message : "Failed to sync profiles"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
