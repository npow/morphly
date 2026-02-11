import { randomUUID } from "node:crypto"
import { getDb } from "@/lib/db"
import type { Contact, ContactIdentities } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowToContact(row: Record<string, unknown>): Contact {
  const db = getDb()

  const identityRows = db
    .prepare("SELECT type, value FROM contact_identities WHERE contact_id = ?")
    .all(row.id as string) as { type: string; value: string }[]

  const identities: ContactIdentities = { email: [], slack: [] }
  for (const identity of identityRows) {
    if (identity.type === "email") identities.email.push(identity.value)
    else if (identity.type === "slack") identities.slack.push(identity.value)
  }

  return {
    id: row.id as string,
    displayName: row.display_name as string,
    identities,
    styleProfileId: (row.style_profile_id as string) ?? null,
    relationship: row.relationship as string,
    metadata: JSON.parse((row.metadata as string) || "{}"),
  }
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export function getAllContacts(options?: {
  search?: string
  hasProfile?: boolean
  limit?: number
  offset?: number
}): Contact[] {
  const db = getDb()

  const conditions: string[] = []
  const params: unknown[] = []

  if (options?.search) {
    conditions.push(
      "(c.display_name LIKE ? OR EXISTS (SELECT 1 FROM contact_identities ci WHERE ci.contact_id = c.id AND ci.value LIKE ?))"
    )
    const pattern = `%${options.search}%`
    params.push(pattern, pattern)
  }

  if (options?.hasProfile === true) {
    conditions.push("c.style_profile_id IS NOT NULL")
  } else if (options?.hasProfile === false) {
    conditions.push("c.style_profile_id IS NULL")
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""
  const limit = options?.limit ?? 50
  const offset = options?.offset ?? 0

  const rows = db
    .prepare(
      `SELECT c.* FROM contacts c ${where} ORDER BY c.display_name ASC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[]

  return rows.map(rowToContact)
}

export function getContact(id: string): Contact | null {
  const db = getDb()

  const row = db.prepare("SELECT * FROM contacts WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined

  if (!row) return null
  return rowToContact(row)
}

export function createContact(data: {
  displayName: string
  identities?: Partial<ContactIdentities>
  relationship?: string
  metadata?: Record<string, unknown>
}): Contact {
  const db = getDb()
  const id = randomUUID()

  const insert = db.transaction(() => {
    db.prepare(
      `INSERT INTO contacts (id, display_name, relationship, metadata)
       VALUES (?, ?, ?, ?)`
    ).run(
      id,
      data.displayName,
      data.relationship ?? "unknown",
      JSON.stringify(data.metadata ?? {})
    )

    if (data.identities?.email) {
      const stmt = db.prepare(
        "INSERT OR IGNORE INTO contact_identities (contact_id, type, value) VALUES (?, 'email', ?)"
      )
      for (const email of data.identities.email) {
        stmt.run(id, email)
      }
    }

    if (data.identities?.slack) {
      const stmt = db.prepare(
        "INSERT OR IGNORE INTO contact_identities (contact_id, type, value) VALUES (?, 'slack', ?)"
      )
      for (const handle of data.identities.slack) {
        stmt.run(id, handle)
      }
    }
  })

  insert()

  return getContact(id)!
}

export function updateContact(
  id: string,
  data: {
    displayName?: string
    identities?: Partial<ContactIdentities>
    styleProfileId?: string | null
    relationship?: string
    metadata?: Record<string, unknown>
  }
): Contact {
  const db = getDb()

  const update = db.transaction(() => {
    const sets: string[] = []
    const params: unknown[] = []

    if (data.displayName !== undefined) {
      sets.push("display_name = ?")
      params.push(data.displayName)
    }
    if (data.styleProfileId !== undefined) {
      sets.push("style_profile_id = ?")
      params.push(data.styleProfileId)
    }
    if (data.relationship !== undefined) {
      sets.push("relationship = ?")
      params.push(data.relationship)
    }
    if (data.metadata !== undefined) {
      sets.push("metadata = ?")
      params.push(JSON.stringify(data.metadata))
    }

    if (sets.length > 0) {
      sets.push("updated_at = datetime('now')")
      params.push(id)
      db.prepare(`UPDATE contacts SET ${sets.join(", ")} WHERE id = ?`).run(
        ...params
      )
    }

    // Replace identities if provided
    if (data.identities) {
      if (data.identities.email !== undefined) {
        db.prepare(
          "DELETE FROM contact_identities WHERE contact_id = ? AND type = 'email'"
        ).run(id)
        const stmt = db.prepare(
          "INSERT OR IGNORE INTO contact_identities (contact_id, type, value) VALUES (?, 'email', ?)"
        )
        for (const email of data.identities.email) {
          stmt.run(id, email)
        }
      }

      if (data.identities.slack !== undefined) {
        db.prepare(
          "DELETE FROM contact_identities WHERE contact_id = ? AND type = 'slack'"
        ).run(id)
        const stmt = db.prepare(
          "INSERT OR IGNORE INTO contact_identities (contact_id, type, value) VALUES (?, 'slack', ?)"
        )
        for (const handle of data.identities.slack) {
          stmt.run(id, handle)
        }
      }
    }
  })

  update()

  return getContact(id)!
}

export function deleteContact(id: string): void {
  const db = getDb()
  db.prepare("DELETE FROM contacts WHERE id = ?").run(id)
}

export function getContactByEmail(email: string): Contact | null {
  const db = getDb()

  const row = db
    .prepare(
      `SELECT c.* FROM contacts c
       JOIN contact_identities ci ON ci.contact_id = c.id
       WHERE ci.type = 'email' AND ci.value = ?
       LIMIT 1`
    )
    .get(email) as Record<string, unknown> | undefined

  if (!row) return null
  return rowToContact(row)
}

export function getContactCount(): number {
  const db = getDb()
  const row = db.prepare("SELECT COUNT(*) as count FROM contacts").get() as {
    count: number
  }
  return row.count
}
