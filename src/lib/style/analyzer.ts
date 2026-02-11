import { chatJSON } from "@/lib/llm"
import type { StyleDimensions, StylePatterns } from "@/types"

const SYSTEM_PROMPT = `You are a communication style analyst using established psycholinguistic frameworks (LIWC, Heylighen-Dewaele, de Vries CSI).

Given a sample of someone's messages, analyze their writing style and return a JSON object with these fields:

Dimensions (all numbers from 0.0 to 1.0):
- analyticalThinking: LIWC summary variable. Formal, logical, hierarchical reasoning (1.0) vs. informal, personal, narrative style (0.0). High scorers use articles, prepositions, and complex syntax. Low scorers use pronouns, auxiliary verbs, and storytelling.
- clout: LIWC summary variable. Confident, assertive, high-status language (1.0) vs. tentative, humble, deferential language (0.0). High scorers use "we", certainty words, and imperatives. Low scorers use hedges ("maybe", "I think"), questions, and qualifiers.
- authenticity: LIWC summary variable. Personal, honest, vulnerable, self-disclosing (1.0) vs. guarded, distanced, polished, corporate (0.0). High scorers use "I", admit uncertainty, share feelings. Low scorers use passive voice, abstract language, and avoid self-reference.
- emotionalTone: LIWC summary variable. Positive, upbeat, enthusiastic (1.0) vs. negative, anxious, critical (0.0). 0.5 is neutral. Considers emoji, exclamation marks, positive/negative emotion words, humor.
- formality: Heylighen-Dewaele formality measure. Professional, formal register (1.0) vs. casual, conversational register (0.0). Based on POS ratios: nouns, adjectives, prepositions, articles signal formality; pronouns, verbs, adverbs, interjections signal informality.
- conciseness: de Vries CSI Preciseness dimension. Terse, to-the-point, economical with words (1.0) vs. verbose, elaborative, long-winded (0.0).

Patterns (strings/booleans):
- greetingStyle: their typical greeting (e.g. "Hey", "Hi team", "Dear", or "" if none)
- signoffStyle: their typical sign-off (e.g. "Thanks", "Best", "Cheers", or "" if none)
- preferredFormat: "plain", "markdown", or "html"
- usesHeadings: boolean
- usesBulletPoints: boolean
- usesNumberedLists: boolean
- usesTables: boolean
- averageSentenceLength: number (words per sentence)
- averageMessageLength: number (words per message)

Return ONLY valid JSON with ALL fields at the top level (do NOT nest under "Dimensions" or "Patterns" keys). Be precise and differentiate between people. A person who says "lol sure" should score very differently from someone who writes "Per our earlier discussion, I'd recommend we proceed with option B."

Example response format:
{"analyticalThinking":0.7,"clout":0.4,"authenticity":0.8,"emotionalTone":0.6,"formality":0.3,"conciseness":0.5,"greetingStyle":"Hey","signoffStyle":"","preferredFormat":"plain","usesHeadings":false,"usesBulletPoints":false,"usesNumberedLists":false,"usesTables":false,"averageSentenceLength":12,"averageMessageLength":45}`

interface AnalysisResult {
  analyticalThinking: number
  clout: number
  authenticity: number
  emotionalTone: number
  formality: number
  conciseness: number
  greetingStyle: string
  signoffStyle: string
  preferredFormat: string
  usesHeadings: boolean
  usesBulletPoints: boolean
  usesNumberedLists: boolean
  usesTables: boolean
  averageSentenceLength: number
  averageMessageLength: number
}

export async function analyzeMessages(
  messages: string[]
): Promise<Partial<StyleDimensions & StylePatterns>> {
  if (messages.length === 0) return {}

  // Sample up to 50 messages to keep the prompt reasonable
  const sampled =
    messages.length > 50
      ? messages
          .sort(() => Math.random() - 0.5)
          .slice(0, 50)
      : messages

  const userPrompt = `Analyze the writing style from these ${sampled.length} messages:\n\n${sampled.map((m, i) => `[${i + 1}] ${m}`).join("\n\n")}`

  const raw = await chatJSON<Record<string, unknown>>(SYSTEM_PROMPT, userPrompt)

  // Flatten nested responses (e.g. { Dimensions: { ... }, Patterns: { ... } })
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      Object.assign(result, value)
    } else {
      result[key] = value
    }
  }

  // Log which fields the LLM actually returned vs defaulted
  const num = (k: string, fallback = 0.5) => {
    const v = result[k]
    return typeof v === "number" ? v : fallback
  }
  const str = (k: string, fallback = "") => {
    const v = result[k]
    return typeof v === "string" ? v : fallback
  }
  const bool = (k: string, fallback = false) => {
    const v = result[k]
    return typeof v === "boolean" ? v : fallback
  }

  const expectedDims = ["analyticalThinking", "clout", "authenticity", "emotionalTone", "formality", "conciseness"] as const
  const missing = expectedDims.filter((k) => result[k] === undefined || result[k] === null)
  if (missing.length > 0) {
    console.warn(`[analyzer] LLM response missing fields: ${missing.join(", ")}. Got keys: ${Object.keys(result).join(", ")}`)
  }
  console.log(`[analyzer] ${sampled.length} msgs → AT=${result.analyticalThinking} CL=${result.clout} AU=${result.authenticity} ET=${result.emotionalTone} FO=${result.formality} CO=${result.conciseness}`)

  return {
    analyticalThinking: clamp(num("analyticalThinking")),
    clout: clamp(num("clout")),
    authenticity: clamp(num("authenticity")),
    emotionalTone: clamp(num("emotionalTone")),
    formality: clamp(num("formality")),
    conciseness: clamp(num("conciseness")),
    greetingStyle: str("greetingStyle"),
    signoffStyle: str("signoffStyle"),
    preferredFormat: str("preferredFormat", "plain"),
    usesHeadings: bool("usesHeadings"),
    usesBulletPoints: bool("usesBulletPoints"),
    usesNumberedLists: bool("usesNumberedLists"),
    usesTables: bool("usesTables"),
    averageSentenceLength: num("averageSentenceLength", 0),
    averageMessageLength: num("averageMessageLength", 0),
    typicalResponseTime: 0,
  }
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value))
}
