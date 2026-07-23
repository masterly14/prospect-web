import { createDeepSeek } from "@ai-sdk/deepseek"
import type { LanguageModel } from "ai"

import { getModelId } from "@/lib/ai/models"

let provider: ReturnType<typeof createDeepSeek> | null = null

function getDeepSeekProvider() {
  if (provider) return provider

  const apiKey = process.env.DEEPSEEK_API_KEY?.trim()
  if (!apiKey) {
    throw new Error(
      "DEEPSEEK_API_KEY is missing. Get one at https://platform.deepseek.com/api_keys and add it to .env"
    )
  }

  provider = createDeepSeek({ apiKey })
  return provider
}

export function getQualifierModel(): LanguageModel {
  return getDeepSeekProvider()(getModelId())
}

/** Resets cached provider (tests only). */
export function resetDeepSeekProviderForTests() {
  provider = null
}
