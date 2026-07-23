import { describe, expect, it } from "vitest"

import { DISCOVERY_CITIES } from "./geography"
import {
  buildDiscoveryQueries,
  discoveryQueryCatalogSize,
  pickDiscoveryQueries,
} from "./queries"

describe("discovery queries", () => {
  it("covers core and tourist cities with city + area queries", () => {
    const all = buildDiscoveryQueries()
    expect(DISCOVERY_CITIES).toContain("Pereira")
    expect(DISCOVERY_CITIES).toContain("Cartagena")
    expect(DISCOVERY_CITIES).toContain("Santa Marta")
    expect(all.some((q) => q.city === "Bogotá" && !q.area)).toBe(true)
    expect(all.some((q) => q.city === "Pereira")).toBe(true)
    expect(all.some((q) => q.area === "Chapinero")).toBe(true)
    expect(all.some((q) => q.area === "Bocagrande")).toBe(true)
    expect(all.some((q) => q.area === "El Poblado")).toBe(true)
    expect(discoveryQueryCatalogSize()).toBeGreaterThan(100)
  })

  it("pickDiscoveryQueries returns at most maxQueries without duplicates", () => {
    const picked = pickDiscoveryQueries(32)
    expect(picked).toHaveLength(32)
    const keys = new Set(picked.map((q) => q.query))
    expect(keys.size).toBe(32)
  })
})
