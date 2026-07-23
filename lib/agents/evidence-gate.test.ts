import { describe, expect, it } from "vitest"

import type { LlmQualification } from "@/lib/agents/contracts"
import { applyEvidenceGate } from "@/lib/agents/qualifier"
import { quoteExistsInCorpus } from "@/lib/scraping/utils"

const baseLlm = (overrides: Partial<LlmQualification> = {}): LlmQualification => ({
  es_icp: true,
  score: 75,
  unidades_estimadas: null,
  ciudades: ["Bogotá"],
  tiene_cta_propietarios: false,
  evidencia: [],
  razon_descarte: null,
  contacto_detectado: { email: null, telefono: null, whatsapp: null },
  nivel_confianza: "alta",
  ...overrides,
})

describe("applyEvidenceGate", () => {
  it("keeps confidence when verified quotes remain", () => {
    const valid = [
      {
        url: "https://cozyapartments.com.co/",
        quote: "Apartamentos amoblados para estadías medianas y largas",
        signal: "alquiler_amoblado",
      },
    ]
    const invalid = [
      {
        url: "https://cozyapartments.com.co/",
        quote: "Cita inventada que no existe",
        signal: "hallucination",
      },
    ]

    const result = applyEvidenceGate(baseLlm(), valid, invalid)
    expect(result.nivel_confianza).toBe("alta")
    expect(result.razon_descarte).toBeNull()
    expect(result.evidencia).toEqual(valid)
  })

  it("forces baja only when every quote fails", () => {
    const invalid = [
      {
        url: "https://example.com/",
        quote: "texto inventado",
        signal: "hallucination",
      },
    ]

    const result = applyEvidenceGate(baseLlm(), [], invalid)
    expect(result.nivel_confianza).toBe("baja")
    expect(result.razon_descarte).toMatch(/Ninguna cita/)
  })
})

describe("quoteExistsInCorpus soft match", () => {
  it("accepts punctuation / accent drift and contiguous chunks", () => {
    const corpus =
      "Apartamentos amoblados para estadías medianas y largas. Perfectos para ejecutivos, expatriados y viajeros."
    expect(
      quoteExistsInCorpus(
        "Apartamentos amoblados para estadías medianas y largas",
        corpus
      )
    ).toBe(true)
    expect(
      quoteExistsInCorpus(
        "Apartamentos amoblados, para estadías medianas y largas — perfectos para ejecutivos expatriados",
        corpus
      )
    ).toBe(true)
    expect(quoteExistsInCorpus("cadena hotelera boutique exclusiva", corpus)).toBe(
      false
    )
  })
})
