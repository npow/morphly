import OpenAI from "openai"

const client = new OpenAI({
  baseURL:
    process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY ?? "",
})

const DEFAULT_MODEL = process.env.OPENROUTER_MODEL ?? "google/gemini-2.0-flash-001"

export async function chatJSON<T>(
  systemPrompt: string,
  userPrompt: string,
  options?: { model?: string }
): Promise<T> {
  const model = options?.model ?? DEFAULT_MODEL
  console.log(`[llm] chatJSON model=${model} prompt=${userPrompt.slice(0, 80)}...`)

  const response = await client.chat.completions.create({
    model,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  })

  const raw = response.choices[0]?.message?.content
  if (!raw) throw new Error("Empty LLM response")

  // Handle markdown-wrapped JSON (```json\n{...}\n```)
  const text = raw.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim()

  console.log(`[llm] response (first 200 chars): ${text.slice(0, 200)}`)

  try {
    return JSON.parse(text) as T
  } catch (e) {
    console.error(`[llm] JSON parse failed. Raw response:\n${raw}`)
    throw e
  }
}
