import { describe, expect, it } from "vitest"

import { matchIcpExclusionIds } from "@/lib/agents/qualifier"

describe("matchIcpExclusionIds", () => {
  it("flags marketplace/app operators like Amobladosenmedellin", () => {
    const corpus = `
      Nuestra App Disponible Ahora Con Amoblados App, encuentra el apartamento.
      Disponible en Apple Store y en Google Play.
      Anuncia tu Amoblado Publica en 3 Minutos
      Plataformas Asociadas Respaldados por nuestras plataformas aliadas
      Amoblados.co by Bnbsale
      Comparativa de las plataformas Amoblados en Medellin
    `

    const matched = matchIcpExclusionIds(corpus)
    expect(matched).toEqual(
      expect.arrayContaining([
        "marketplace_app",
        "listing_platform",
        "pms_competitor",
      ])
    )
  })

  it("does not flag operational operators like Cozy", () => {
    const corpus = `
      Apartamentos amoblados para estadías medianas y largas.
      Ideales para ejecutivos, expatriados, productoras de TV y empresas.
      Compra, venta y arriendo de inmuebles.
      WhatsApp +57 3114834813 Parque de la 93 Bogotá.
      Cozy Apartments SAS
    `

    expect(matchIcpExclusionIds(corpus)).toEqual([])
  })
})
