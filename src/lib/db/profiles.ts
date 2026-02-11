import { getDb } from "@/lib/db"
import type { StyleProfile, StyleDimensions } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowToProfile(row: Record<string, unknown>): StyleProfile {
  return {
    contactId: row.contact_id as string,
    source: row.source as string,
    confidence: row.confidence as number,
    dataPoints: row.data_points as number,
    lastUpdated: row.last_updated as string,
    dimensions: JSON.parse((row.dimensions as string) || "{}"),
    patterns: JSON.parse((row.patterns as string) || "{}"),
    overrides: row.overrides ? JSON.parse(row.overrides as string) : null,
  }
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export function getProfile(contactId: string): StyleProfile | null {
  const db = getDb()

  const row = db
    .prepare("SELECT * FROM style_profiles WHERE contact_id = ?")
    .get(contactId) as Record<string, unknown> | undefined

  if (!row) return null
  return rowToProfile(row)
}

export function upsertProfile(
  contactId: string,
  data: {
    source?: string
    confidence?: number
    dataPoints?: number
    dimensions?: StyleProfile["dimensions"]
    patterns?: StyleProfile["patterns"]
    overrides?: Partial<StyleDimensions> | null
  }
): StyleProfile {
  const db = getDb()

  const existing = db
    .prepare("SELECT 1 FROM style_profiles WHERE contact_id = ?")
    .get(contactId)

  if (existing) {
    const sets: string[] = []
    const params: unknown[] = []

    if (data.source !== undefined) {
      sets.push("source = ?")
      params.push(data.source)
    }
    if (data.confidence !== undefined) {
      sets.push("confidence = ?")
      params.push(data.confidence)
    }
    if (data.dataPoints !== undefined) {
      sets.push("data_points = ?")
      params.push(data.dataPoints)
    }
    if (data.dimensions !== undefined) {
      sets.push("dimensions = ?")
      params.push(JSON.stringify(data.dimensions))
    }
    if (data.patterns !== undefined) {
      sets.push("patterns = ?")
      params.push(JSON.stringify(data.patterns))
    }
    if (data.overrides !== undefined) {
      sets.push("overrides = ?")
      params.push(data.overrides ? JSON.stringify(data.overrides) : null)
    }

    if (sets.length > 0) {
      sets.push("last_updated = datetime('now')")
      params.push(contactId)
      db.prepare(
        `UPDATE style_profiles SET ${sets.join(", ")} WHERE contact_id = ?`
      ).run(...params)
    }
  } else {
    db.prepare(
      `INSERT INTO style_profiles
        (contact_id, source, confidence, data_points, dimensions, patterns, overrides)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      contactId,
      data.source ?? "auto",
      data.confidence ?? 0,
      data.dataPoints ?? 0,
      JSON.stringify(data.dimensions ?? {}),
      JSON.stringify(data.patterns ?? {}),
      data.overrides ? JSON.stringify(data.overrides) : null
    )

    // Link back to contact
    db.prepare(
      "UPDATE contacts SET style_profile_id = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(contactId, contactId)
  }

  return getProfile(contactId)!
}

export function updateOverrides(
  contactId: string,
  overrides: Partial<StyleDimensions> | null
): StyleProfile {
  const db = getDb()

  const existing = db
    .prepare("SELECT 1 FROM style_profiles WHERE contact_id = ?")
    .get(contactId)

  if (!existing) {
    // Create a minimal profile with overrides only
    return upsertProfile(contactId, { overrides })
  }

  db.prepare(
    "UPDATE style_profiles SET overrides = ?, last_updated = datetime('now') WHERE contact_id = ?"
  ).run(overrides ? JSON.stringify(overrides) : null, contactId)

  return getProfile(contactId)!
}

export function getProfilesCount(): number {
  const db = getDb()
  const row = db
    .prepare("SELECT COUNT(*) as count FROM style_profiles")
    .get() as { count: number }
  return row.count
}
