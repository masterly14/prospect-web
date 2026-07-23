import { describe, expect, it } from "vitest"
import { seedLeadSchema, llmQualificationSchema, reviewDecisionSchema } from "@/lib/agents/contracts"
import { enrichFromSnapshot } from "@/lib/agents/enricher"
import { quoteExistsInCorpus } from "@/lib/scraping/utils"
import { syntheticFixtures } from "@/lib/agents/__fixtures__/synthetic-sites"
import type { ScrapeSnapshot } from "@/lib/agents/contracts"

describe("contracts", () => {
  it("validates seed leads", () => {
    const parsed = seedLeadSchema.parse({
      domain: "spothostrental.com",
      seedUrl: "https://spothostrental.com",
      companyName: "SpotHost",
    })
    expect(parsed.domain).toBe("spothostrental.com")
  })

  it("validates review decisions", () => {
    expect(reviewDecisionSchema.parse({ decision: "approved" }).decision).toBe("approved")
  })

  it("validates llm qualification shape", () => {
    const parsed = llmQualificationSchema.parse({
      es_icp: true,
      score: 80,
      unidades_estimadas: 80,
      ciudades: ["Medellín"],
      tiene_cta_propietarios: true,
      evidencia: [
        {
          url: "https://example.com",
          quote: "Publica tu propiedad",
          signal: "cta_propietarios",
        },
      ],
      razon_descarte: null,
      contacto_detectado: { email: null, telefono: null, whatsapp: null },
      nivel_confianza: "alta",
    })
    expect(parsed.es_icp).toBe(true)
  })
})

describe("synthetic exclusion fixtures", () => {
  it("hotel fixture contains exclusion vocabulary", () => {
    expect(syntheticFixtures.hotel.text).toMatch(/cadena hotelera/i)
  })

  it("positive fixture contains owner CTA language", () => {
    expect(syntheticFixtures.propertyManager.text).toMatch(/publica tu propiedad/i)
    expect(
      quoteExistsInCorpus("reporte mensual de ingresos", syntheticFixtures.propertyManager.text)
    ).toBe(true)
  })
})

describe("enrichFromSnapshot", () => {
  it("pulls contacts and founder from snapshot only", () => {
    const snapshot: ScrapeSnapshot = {
      domain: "cozyapartments.com.co",
      seedUrl: "https://cozyapartments.com.co",
      scrapedAt: new Date().toISOString(),
      combinedText: "Fundador: Juan Mendez. Contacto WhatsApp disponible.",
      pages: [
        {
          url: "https://cozyapartments.com.co/contacto",
          pageType: "contact",
          title: "Contacto",
          metaDescription: null,
          textContent: "Fundador: Juan Mendez",
          contentHash: "abc",
          emails: ["hola@cozyapartments.com.co"],
          phones: ["+573001112233"],
          whatsapp: "https://wa.me/573001112233",
          socialLinks: { instagram: "https://instagram.com/cozy" },
          error: null,
        },
      ],
    }

    const enrichment = enrichFromSnapshot(snapshot)
    expect(enrichment.email).toBe("hola@cozyapartments.com.co")
    expect(enrichment.founderName).toBe("Juan Mendez")
    expect(enrichment.source).toBe("site_snapshot")
  })
})
