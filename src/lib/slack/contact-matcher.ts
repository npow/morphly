import type { SlackUser } from "@/types"
import { getContactByEmail, updateContact } from "@/lib/db/contacts"

/**
 * Match Slack users to existing contacts by email.
 * Returns a map of slackUserId → contactId.
 * Also updates the contact's slack identity if not already present.
 */
export function matchSlackUsersToContacts(
  slackUsers: SlackUser[]
): Map<string, string> {
  const matched = new Map<string, string>()

  for (const user of slackUsers) {
    if (!user.email || user.isBot) continue

    const contact = getContactByEmail(user.email)
    if (!contact) continue

    matched.set(user.id, contact.id)

    // Add Slack identity to contact if not already present
    const slackHandle = `@${user.name}`
    if (!contact.identities.slack.includes(slackHandle)) {
      updateContact(contact.id, {
        identities: {
          slack: [...contact.identities.slack, slackHandle],
        },
      })
    }
  }

  return matched
}
