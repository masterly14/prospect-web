import { describe, expect, it } from "vitest"
import { quoteExistsInCorpus } from "@/lib/scraping/utils"
import type { EvidenceItem } from "@/lib/agents/contracts"
import { syntheticFixtures } from "@/lib/agents/__fixtures__/synthetic-sites"

function validateEvidence(items: EvidenceItem[], corpus: string) {
  return items.map((item) => ({
    ...item,
    ok: quoteExistsInCorpus(item.quote, corpus),
  }))
}

describe("evidence validation", () => {
  it("accepts quotes present in corpus", () => {
    const corpus = syntheticFixtures.propertyManager.text
    const result = validateEvidence(
      [
        {
          url: "https://synthetic.example/owners",
          quote: "Publica tu propiedad",
          signal: "cta_propietarios",
        },
      ],
      corpus
    )
    expect(result[0]?.ok).toBe(true)
  })

  it("rejects hallucinated quotes", () => {
    const corpus = syntheticFixtures.propertyManager.text
    const result = validateEvidence(
      [
        {
          url: "https://synthetic.example",
          quote: "Somos una cadena hotelera internacional",
          signal: "false_signal",
        },
      ],
      corpus
    )
    expect(result[0]?.ok).toBe(false)
  })
})
