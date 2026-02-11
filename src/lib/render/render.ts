import { chatJSON } from "@/lib/llm"
import type { EmailInvariant, StyleProfile } from "@/types"
import { RENDER_SYSTEM_PROMPT, buildRenderUserMessage } from "./prompts"

// ---------------------------------------------------------------------------
// Main rendering function
// ---------------------------------------------------------------------------

export async function renderEmail(
  invariant: EmailInvariant,
  profile: StyleProfile,
  options?: {
    format?: string
    adaptationLevel?: string
  }
): Promise<{ html: string; plainText: string }> {
  const userMessage = buildRenderUserMessage(invariant, profile, {
    format: options?.format,
    adaptationLevel: options?.adaptationLevel,
  })

  const parsed = await chatJSON<{ html: string; plainText: string }>(
    RENDER_SYSTEM_PROMPT,
    userMessage
  )

  return {
    html: typeof parsed.html === "string" ? parsed.html : "",
    plainText: typeof parsed.plainText === "string" ? parsed.plainText : "",
  }
}
