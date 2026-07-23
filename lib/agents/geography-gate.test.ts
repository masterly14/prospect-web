import { describe, expect, it } from "vitest"

import type { LlmQualification } from "@/lib/agents/contracts"
import { applyGeographyGate } from "@/lib/agents/qualifier"

function qualification(ciudades: string[]): LlmQualification {
  return {
    es_icp: true,
    score: 85,
    unidades_estimadas: 20,
    ciudades,
    tiene_cta_propietarios: true,
    evidencia: [],
    razon_descarte: null,
    contacto_detectado: { email: null, telefono: null, whatsapp: null },
    nivel_confianza: "alta",
  }
}

describe("applyGeographyGate", () => {
  it("accepts operators in Bogotá or Medellín", () => {
    expect(
      applyGeographyGate(
        qualification(["Bogotá"]),
        "Apartamentos amoblados en Bogotá, Colombia"
      ).es_icp
    ).toBe(true)
  })

  it("accepts tourist-market cities like Pereira and Cartagena", () => {
    expect(
      applyGeographyGate(
        qualification(["Pereira"]),
        "Administración Airbnb en Pereira y Dosquebradas"
      ).es_icp
    ).toBe(true)
    expect(
      applyGeographyGate(
        qualification(["Cartagena"]),
        "Alquileres amoblados en Cartagena Bocagrande"
      ).es_icp
    ).toBe(true)
  })

  it("rejects Vacation Benalmádena even if its business model fits", () => {
    const result = applyGeographyGate(
      qualification(["Benalmádena", "Torremolinos", "Málaga"]),
      "Vacation Benalmádena & Torremolinos. Holiday rentals in Málaga, Spain."
    )

    expect(result.es_icp).toBe(false)
    expect(result.score).toBeLessThanOrEqual(15)
    expect(result.razon_descarte).toMatch(/Fuera del mercado geográfico/)
  })

  it("rejects a city outside the Colombian tourist target list", () => {
    expect(
      applyGeographyGate(qualification(["Pasto"]), "Alquileres en Pasto")
        .es_icp
    ).toBe(false)
  })
})
