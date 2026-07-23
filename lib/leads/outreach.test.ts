import { describe, expect, it } from "vitest"

import { hasCallableContact } from "@/lib/leads/outreach"

describe("hasCallableContact", () => {
  it("accepts phone or whatsapp", () => {
    expect(hasCallableContact({ phone: "+57 300", whatsapp: null })).toBe(true)
    expect(hasCallableContact({ phone: null, whatsapp: "57300" })).toBe(true)
    expect(hasCallableContact({ phone: "  ", whatsapp: null })).toBe(false)
    expect(hasCallableContact({ phone: null, whatsapp: null })).toBe(false)
  })
})
