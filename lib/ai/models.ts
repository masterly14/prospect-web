/**
 * DeepSeek API model IDs (direct, not AI Gateway).
 * @see https://api-docs.deepseek.com/
 */
export const DEEPSEEK_MODELS = {
  /** Default: fast + cheap, good for structured ICP classification */
  flash: "deepseek-v4-flash",
  /** Higher reasoning depth for ambiguous / gray-zone leads */
  pro: "deepseek-v4-pro",
} as const

export type DeepSeekModelId = (typeof DEEPSEEK_MODELS)[keyof typeof DEEPSEEK_MODELS]

export const DEFAULT_AI_MODEL = DEEPSEEK_MODELS.flash

export function getModelId(): DeepSeekModelId | string {
  return process.env.AI_MODEL?.trim() || DEFAULT_AI_MODEL
}
