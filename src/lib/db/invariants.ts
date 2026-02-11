import { getDb } from "@/lib/db"
import type { EmailInvariant } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowToInvariant(row: Record<string, unknown>): EmailInvariant {
  return {
    id: row.id as string,
    sourceEmailId: row.source_email_id as string,
    extractedAt: row.extracted_at as string,
    modelUsed: row.model_used as string,
    confidence: row.confidence as number,
    subject: row.subject as string,
    facts: JSON.parse((row.facts as string) || "[]"),
    actionItems: JSON.parse((row.action_items as string) || "[]"),
    questions: JSON.parse((row.questions as string) || "[]"),
    decisions: JSON.parse((row.decisions as string) || "[]"),
    context: JSON.parse((row.context as string) || "{}"),
    sentiment: JSON.parse((row.sentiment as string) || "{}"),
    references: JSON.parse((row.references as string) || "[]"),
    threadContext: JSON.parse((row.thread_context as string) || "{}"),
  }
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export function getInvariant(emailId: string): EmailInvariant | null {
  const db = getDb()

  const row = db
    .prepare("SELECT * FROM invariants WHERE source_email_id = ?")
    .get(emailId) as Record<string, unknown> | undefined

  if (!row) return null
  return rowToInvariant(row)
}

export function saveInvariant(invariant: EmailInvariant): void {
  const db = getDb()

  db.prepare(
    `INSERT OR REPLACE INTO invariants
      (id, source_email_id, extracted_at, model_used, confidence, subject,
       facts, action_items, questions, decisions, context, sentiment,
       "references", thread_context)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    invariant.id,
    invariant.sourceEmailId,
    invariant.extractedAt,
    invariant.modelUsed,
    invariant.confidence,
    invariant.subject,
    JSON.stringify(invariant.facts),
    JSON.stringify(invariant.actionItems),
    JSON.stringify(invariant.questions),
    JSON.stringify(invariant.decisions),
    JSON.stringify(invariant.context),
    JSON.stringify(invariant.sentiment),
    JSON.stringify(invariant.references),
    JSON.stringify(invariant.threadContext)
  )
}

export function evictOldInvariants(maxAgeDays: number): number {
  const db = getDb()

  const result = db
    .prepare(
      `DELETE FROM invariants
       WHERE extracted_at < datetime('now', '-' || ? || ' days')`
    )
    .run(maxAgeDays)

  return result.changes
}
