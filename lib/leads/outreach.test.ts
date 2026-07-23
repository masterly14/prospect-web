import { describe, expect, it } from "vitest"

import { defaultRecallAt, hasCallableContact } from "@/lib/leads/outreach"

describe("hasCallableContact", () => {
  it("accepts phone or whatsapp", () => {
    expect(hasCallableContact({ phone: "+57 300", whatsapp: null })).toBe(true)
    expect(hasCallableContact({ phone: null, whatsapp: "57300" })).toBe(true)
    expect(hasCallableContact({ phone: "  ", whatsapp: null })).toBe(false)
    expect(hasCallableContact({ phone: null, whatsapp: null })).toBe(false)
  })
})

describe("defaultRecallAt", () => {
  it("schedules no_answer and callback ~2h later", () => {
    const from = new Date("2026-07-23T12:00:00.000Z")
    const recall = defaultRecallAt("no_answer", from)
    expect(recall?.toISOString()).toBe("2026-07-23T14:00:00.000Z")
    expect(defaultRecallAt("callback", from)?.getTime()).toBe(recall?.getTime())
  })

  it("does not auto-schedule terminal outcomes", () => {
    expect(defaultRecallAt("meeting_set")).toBeNull()
    expect(defaultRecallAt("do_not_call")).toBeNull()
  })
})
