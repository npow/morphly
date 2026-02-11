import type { EmailInvariant, StyleProfile } from "@/types"

// ---------------------------------------------------------------------------
// System prompt
// ---------------------------------------------------------------------------

export const RENDER_SYSTEM_PROMPT = `You are an email rendering engine. Your task is to transform structured email invariants into a natural, well-written email body.

Critical constraints:
1. The output MUST contain ALL facts, action items, questions, and decisions from the invariants. Do not omit anything.
2. Do NOT add any new information, claims, or content that is not present in the invariants.
3. Format the email according to the recipient's communication style preferences provided in the style profile.
4. The rendered email should read naturally — it should not feel like a template or a list unless the style profile indicates that format.
5. Adapt analytical thinking, clout, authenticity, emotional tone, formality, and conciseness to match the style dimensions.
6. Use the greeting style and sign-off style from the patterns if provided.
7. Match the preferred format (plain text, markdown, or HTML).
8. Respect the sentiment and tone from the invariants.

Output format:
- Provide your response as a JSON object with two fields: "html" and "plainText".
- The "html" field should contain the email body as clean, semantic HTML (no <html>, <head>, or <body> tags — just the inner content).
- The "plainText" field should contain a plain-text version of the same content.
- Do not wrap the JSON in markdown code fences.`

// ---------------------------------------------------------------------------
// User message builder
// ---------------------------------------------------------------------------

export function buildRenderUserMessage(
  invariant: EmailInvariant,
  profile: StyleProfile,
  context?: { format?: string; adaptationLevel?: string }
): string {
  const parts: string[] = []

  parts.push(`<invariants>`)
  parts.push(`<subject>${invariant.subject}</subject>`)

  if (invariant.facts.length > 0) {
    parts.push(`<facts>`)
    for (const fact of invariant.facts) {
      parts.push(`  - ${fact.content} (confidence: ${fact.confidence})`)
    }
    parts.push(`</facts>`)
  }

  if (invariant.actionItems.length > 0) {
    parts.push(`<action-items>`)
    for (const item of invariant.actionItems) {
      let line = `  - ${item.description}`
      if (item.assignee) line += ` [assignee: ${item.assignee}]`
      if (item.dueDate) line += ` [due: ${item.dueDate}]`
      line += ` [priority: ${item.priority}]`
      parts.push(line)
    }
    parts.push(`</action-items>`)
  }

  if (invariant.questions.length > 0) {
    parts.push(`<questions>`)
    for (const q of invariant.questions) {
      let line = `  - ${q.question}`
      if (q.askedBy) line += ` [asked by: ${q.askedBy}]`
      if (q.answered && q.answer) line += ` [answer: ${q.answer}]`
      parts.push(line)
    }
    parts.push(`</questions>`)
  }

  if (invariant.decisions.length > 0) {
    parts.push(`<decisions>`)
    for (const d of invariant.decisions) {
      let line = `  - ${d.description}`
      if (d.madeBy) line += ` [by: ${d.madeBy}]`
      if (d.rationale) line += ` [rationale: ${d.rationale}]`
      parts.push(line)
    }
    parts.push(`</decisions>`)
  }

  parts.push(`<context>`)
  parts.push(`  Topic: ${invariant.context.topic}`)
  if (invariant.context.project) {
    parts.push(`  Project: ${invariant.context.project}`)
  }
  parts.push(`  Urgency: ${invariant.context.urgency}`)
  parts.push(`  Category: ${invariant.context.category}`)
  parts.push(`</context>`)

  parts.push(`<sentiment>`)
  parts.push(`  Overall: ${invariant.sentiment.overall}`)
  parts.push(`  Tone: ${invariant.sentiment.toneMarkers.join(", ") || "neutral"}`)
  parts.push(`</sentiment>`)

  if (invariant.references.length > 0) {
    parts.push(`<references>`)
    for (const ref of invariant.references) {
      parts.push(`  - [${ref.type}] ${ref.value}${ref.label ? ` (${ref.label})` : ""}`)
    }
    parts.push(`</references>`)
  }

  parts.push(`</invariants>`)

  parts.push("")
  parts.push(`<style-profile>`)
  parts.push(formatStyleProfileForPrompt(profile))
  parts.push(`</style-profile>`)

  if (context?.adaptationLevel) {
    parts.push("")
    parts.push(
      `Adaptation level: ${context.adaptationLevel} (how strongly to adapt to the style profile; "full" means match it closely, "light" means use it as a gentle guide).`
    )
  }

  parts.push("")
  parts.push(
    "Render the email body from these invariants, following the style profile. Return a JSON object with \"html\" and \"plainText\" fields."
  )

  return parts.join("\n")
}

// ---------------------------------------------------------------------------
// Style profile formatter
// ---------------------------------------------------------------------------

export function formatStyleProfileForPrompt(profile: StyleProfile): string {
  const d = profile.dimensions
  const p = profile.patterns
  const lines: string[] = []

  // Apply overrides
  const dims = { ...d, ...(profile.overrides ?? {}) }

  lines.push(`Analytical thinking: ${describeScale(dims.analyticalThinking, "narrative/personal", "logical/hierarchical")}`)
  lines.push(`Clout: ${describeScale(dims.clout, "tentative/deferential", "confident/assertive")}`)
  lines.push(`Authenticity: ${describeScale(dims.authenticity, "guarded/polished", "personal/self-disclosing")}`)
  lines.push(`Emotional tone: ${describeScale(dims.emotionalTone, "negative/critical", "positive/enthusiastic")}`)
  lines.push(`Formality: ${describeScale(dims.formality, "casual", "formal")}`)
  lines.push(`Conciseness: ${describeScale(dims.conciseness, "verbose/elaborative", "terse/to-the-point")}`)

  if (p.greetingStyle) {
    lines.push(`Greeting style: "${p.greetingStyle}"`)
  } else {
    lines.push(`Greeting style: none (jumps straight into content)`)
  }

  if (p.signoffStyle) {
    lines.push(`Sign-off style: "${p.signoffStyle}"`)
  } else {
    lines.push(`Sign-off style: none`)
  }

  lines.push(`Preferred format: ${p.preferredFormat}`)

  const formatPrefs: string[] = []
  if (p.usesHeadings) formatPrefs.push("headings")
  if (p.usesBulletPoints) formatPrefs.push("bullet points")
  if (p.usesNumberedLists) formatPrefs.push("numbered lists")
  if (p.usesTables) formatPrefs.push("tables")
  if (formatPrefs.length > 0) {
    lines.push(`Formatting preferences: uses ${formatPrefs.join(", ")}`)
  } else {
    lines.push(`Formatting preferences: plain prose, no special formatting`)
  }

  lines.push(`Average sentence length: ~${Math.round(p.averageSentenceLength)} words`)
  lines.push(`Average message length: ~${Math.round(p.averageMessageLength)} words`)

  return lines.join("\n")
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function describeScale(
  value: number,
  lowLabel: string,
  highLabel: string
): string {
  if (value <= 0.2) return `${lowLabel} (${value.toFixed(2)})`
  if (value <= 0.4) return `somewhat ${lowLabel} (${value.toFixed(2)})`
  if (value <= 0.6) return `moderate (${value.toFixed(2)})`
  if (value <= 0.8) return `somewhat ${highLabel} (${value.toFixed(2)})`
  return `${highLabel} (${value.toFixed(2)})`
}
