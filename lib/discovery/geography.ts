/**
 * Mercado geográfico de prospección (Colombia — ciudades turísticas / renta corta).
 * Usado por Discovery queries y por el geography gate del calificador.
 */
export const DISCOVERY_CITIES = [
  "Bogotá",
  "Medellín",
  "Pereira",
  "Cartagena",
  "Santa Marta",
  "Cali",
  "Barranquilla",
  "San Andrés",
  "Armenia",
  "Manizales",
  "Bucaramanga",
  "Villa de Leyva",
] as const

export type DiscoveryCity = (typeof DISCOVERY_CITIES)[number]

/** Etiqueta legible para prompts / mensajes de descarte. */
export const TARGET_MARKET_LABEL = DISCOVERY_CITIES.join(", ")

/**
 * Aliases normalizados (sin tildes, minúsculas) para matching en el geography gate.
 * Incluye variantes comunes y zonas satélite frecuentes en sitios de operadores.
 */
export const TARGET_CITY_ALIASES = [
  "bogota",
  "medellin",
  "pereira",
  "dosquebradas",
  "cartagena",
  "bocagrande",
  "getsemani",
  "santa marta",
  "santamarta",
  "rodadero",
  "taganga",
  "cali",
  "barranquilla",
  "san andres",
  "sanandres",
  "armenia",
  "manizales",
  "bucaramanga",
  "villa de leyva",
  "villadeleyva",
  "guatape",
  "envigado",
  "sabaneta",
] as const

/**
 * Zonas locales por ciudad. Arrays vacíos = solo queries a nivel ciudad.
 */
export const DISCOVERY_AREAS: Record<DiscoveryCity, readonly string[]> = {
  Bogotá: [
    "Chapinero",
    "Usaquén",
    "Chicó",
    "Parque de la 93",
    "Zona T",
    "Cedritos",
    "La Candelaria",
    "Teusaquillo",
  ],
  Medellín: [
    "El Poblado",
    "Laureles",
    "Envigado",
    "Provenza",
    "Manila",
    "Sabaneta",
    "Belén",
    "Guatapé",
  ],
  Pereira: ["Dosquebradas", "Circasia", "Cerritos"],
  Cartagena: ["Bocagrande", "Getsemaní", "Centro Histórico", "Manga", "Castillogrande"],
  "Santa Marta": ["Rodadero", "Taganga", "Bello Horizonte", "El Rodadero"],
  Cali: ["Granada", "San Antonio", "Ciudad Jardín", "El Peñón"],
  Barranquilla: ["El Prado", "Alto Prado", "Buenavista"],
  "San Andrés": ["Spratt Bight", "San Luis"],
  Armenia: ["Calarcá", "Quimbaya"],
  Manizales: ["Cable", "Palermo"],
  Bucaramanga: ["Cabecera", "Cañaveral"],
  "Villa de Leyva": [],
}
