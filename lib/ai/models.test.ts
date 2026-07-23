import { describe, expect, it } from "vitest"

import { DEFAULT_AI_MODEL, DEEPSEEK_MODELS, getModelId } from "@/lib/ai/models"

describe("getModelId", () => {
  it("defaults to DeepSeek V4 Flash", () => {
    const previous = process.env.AI_MODEL
    delete process.env.AI_MODEL
    expect(getModelId()).toBe(DEEPSEEK_MODELS.flash)
    expect(DEFAULT_AI_MODEL).toBe("deepseek-v4-flash")
    if (previous) process.env.AI_MODEL = previous
  })

  it("respects AI_MODEL override", () => {
    const previous = process.env.AI_MODEL
    process.env.AI_MODEL = DEEPSEEK_MODELS.pro
    expect(getModelId()).toBe("deepseek-v4-pro")
    if (previous) process.env.AI_MODEL = previous
    else delete process.env.AI_MODEL
  })
})
