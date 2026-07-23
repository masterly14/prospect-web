export const DISCOVERY_CITIES = ["Bogotá", "Medellín"] as const

export const DISCOVERY_QUERY_TEMPLATES = [
  // Oferta a propietarios (property management / co-hosting)
  "administración de propiedades airbnb {city}",
  "co-anfitrión {city} apartamentos",
  "gestión alquiler vacacional {city} propietarios",
  "administramos tu propiedad renta corta {city}",
  // Demanda a huéspedes / empresas (operadores que rentan inventario)
  "apartamentos amoblados alquiler {city}",
  "alquiler temporal empresas {city} apartamentos",
  "renta corporativa apartamentos amoblados {city}",
  "estadías medias largas apartamentos amoblados {city}",
] as const

export type DiscoveryCity = (typeof DISCOVERY_CITIES)[number]

export type DiscoveryQuery = {
  city: DiscoveryCity
  query: string
  template: string
}

export function buildDiscoveryQueries(
  cities: readonly DiscoveryCity[] = DISCOVERY_CITIES,
  templates: readonly string[] = DISCOVERY_QUERY_TEMPLATES
): DiscoveryQuery[] {
  return cities.flatMap((city) =>
    templates.map((template) => ({
      city,
      template,
      query: template.replaceAll("{city}", city),
    }))
  )
}
