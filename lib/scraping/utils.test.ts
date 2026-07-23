import { describe, expect, it } from "vitest"
import {
  classifyPageType,
  extractEmails,
  extractPhones,
  hashContent,
  normalizeDomain,
  normalizeUrl,
  pickKeyInternalLinks,
  quoteExistsInCorpus,
} from "@/lib/scraping/utils"

describe("normalizeDomain", () => {
  it("strips protocol and www", () => {
    expect(normalizeDomain("https://www.SpothostRental.com/path")).toBe("spothostrental.com")
    expect(normalizeDomain("cozyapartments.com.co")).toBe("cozyapartments.com.co")
  })
})

describe("normalizeUrl", () => {
  it("normalizes trailing slash and hash", () => {
    expect(normalizeUrl("https://example.com/about/#team")).toBe("https://example.com/about")
  })
})

describe("classifyPageType", () => {
  it("detects key pages", () => {
    expect(classifyPageType("https://x.com/")).toBe("home")
    expect(classifyPageType("https://x.com/nosotros")).toBe("about")
    expect(classifyPageType("https://x.com/propietarios")).toBe("owners")
    expect(classifyPageType("https://x.com/servicios")).toBe("services")
    expect(classifyPageType("https://x.com/contacto")).toBe("contact")
  })
})

describe("contact extraction", () => {
  it("extracts emails and phones", () => {
    expect(extractEmails("Escribenos a hola@cozyapartments.com.co")).toEqual([
      "hola@cozyapartments.com.co",
    ])
    expect(extractPhones("Llama al +57 301 555 1212").length).toBeGreaterThan(0)
  })
})

describe("hashContent", () => {
  it("is stable", () => {
    expect(hashContent("abc")).toBe(hashContent("abc"))
    expect(hashContent("abc")).not.toBe(hashContent("abcd"))
  })
})

describe("pickKeyInternalLinks", () => {
  it("prefers owners/services pages on same host", () => {
    const links = pickKeyInternalLinks("https://example.com", [
      "https://example.com/propietarios",
      "https://other.com/servicios",
      "https://example.com/blog/post",
      "https://example.com/servicios",
    ])
    expect(links[0]).toContain("/propietarios")
    expect(links).toContain("https://example.com/servicios")
    expect(links.every((l) => l.includes("example.com"))).toBe(true)
  })
})

describe("quoteExistsInCorpus", () => {
  it("matches normalized quotes", () => {
    const corpus = "Administramos tu propiedad de alquiler vacacional en Medellín."
    expect(quoteExistsInCorpus("administramos tu propiedad", corpus)).toBe(true)
    expect(quoteExistsInCorpus("somos una cadena hotelera", corpus)).toBe(false)
  })

  it("ignores punctuation differences", () => {
    const corpus = "Maximizamos la visibilidad de tu propiedad y encontramos el inmueble ideal."
    expect(
      quoteExistsInCorpus(
        "Maximizamos la visibilidad de tu propiedad, y encontramos el inmueble ideal",
        corpus
      )
    ).toBe(true)
  })
})
