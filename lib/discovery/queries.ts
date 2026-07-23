import {
  DISCOVERY_AREAS,
  DISCOVERY_CITIES,
  type DiscoveryCity,
} from "@/lib/discovery/geography"

export {
  DISCOVERY_AREAS,
  DISCOVERY_CITIES,
  TARGET_CITY_ALIASES,
  TARGET_MARKET_LABEL,
  type DiscoveryCity,
} from "@/lib/discovery/geography"

/** Templates a nivel ciudad (`{city}`). */
export const DISCOVERY_CITY_TEMPLATES = [
  // Propietarios / co-hosting
  "administración de propiedades airbnb {city}",
  "co-anfitrión {city} apartamentos",
  "cohost airbnb {city} administración",
  "gestión alquiler vacacional {city} propietarios",
  "administramos tu propiedad renta corta {city}",
  "property manager airbnb {city}",
  "administración apartamentos turísticos {city}",
  // Demanda / inventario propio
  "apartamentos amoblados alquiler {city}",
  "alquiler temporal empresas {city} apartamentos",
  "renta corporativa apartamentos amoblados {city}",
  "estadías medias largas apartamentos amoblados {city}",
  "apartamentos amoblados por días {city}",
  "alquiler amoblado ejecutivo {city}",
  "vivienda corporativa amoblada {city}",
  "alquiler vacacional {city} apartamentos",
] as const

/**
 * Templates de zona (`{area}` + `{city}`).
 * Más específicas → menos overlap con las queries ciudad.
 */
export const DISCOVERY_AREA_TEMPLATES = [
  "apartamentos amoblados alquiler {area} {city}",
  "airbnb administración {area} {city}",
  "cohost airbnb {area}",
  "alquiler temporal amoblado {area} {city}",
  "renta corta apartamentos {area}",
  "apartamentos turísticos administración {area}",
] as const

/** @deprecated use DISCOVERY_CITY_TEMPLATES — kept for older imports */
export const DISCOVERY_QUERY_TEMPLATES = DISCOVERY_CITY_TEMPLATES

export type DiscoveryQuery = {
  city: DiscoveryCity
  query: string
  template: string
  area?: string
}

export function buildDiscoveryQueries(
  cities: readonly DiscoveryCity[] = DISCOVERY_CITIES
): DiscoveryQuery[] {
  const cityLevel: DiscoveryQuery[] = cities.flatMap((city) =>
    DISCOVERY_CITY_TEMPLATES.map((template) => ({
      city,
      template,
      query: template.replaceAll("{city}", city),
    }))
  )

  const areaLevel: DiscoveryQuery[] = cities.flatMap((city) =>
    (DISCOVERY_AREAS[city] ?? []).flatMap((area) =>
      DISCOVERY_AREA_TEMPLATES.map((template) => ({
        city,
        area,
        template,
        query: template.replaceAll("{area}", area).replaceAll("{city}", city),
      }))
    )
  )

  return [...cityLevel, ...areaLevel]
}

/**
 * Elige un slice rotativo del catálogo completo.
 * Con cron 2×/día, cada corrida usa un bloque distinto (ventana de 12h).
 */
export function pickDiscoveryQueries(
  maxQueries: number,
  all: DiscoveryQuery[] = buildDiscoveryQueries()
): DiscoveryQuery[] {
  if (maxQueries <= 0) return []
  if (maxQueries >= all.length) return all

  const slot = Math.floor(Date.now() / (1000 * 60 * 60 * 12))
  const start = (slot * maxQueries) % all.length
  const rotated = [...all.slice(start), ...all.slice(0, start)]
  return rotated.slice(0, maxQueries)
}

export function discoveryQueryCatalogSize(): number {
  return buildDiscoveryQueries().length
}
