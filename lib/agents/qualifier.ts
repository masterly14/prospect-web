import { generateText, Output } from "ai"
import type { EvidenceItem, LlmQualification, Qualification, ScrapeSnapshot } from "@/lib/agents/contracts"
import { llmQualificationSchema } from "@/lib/agents/contracts"
import {
  buildIcpUserPrompt,
  ICP_PROMPT_VERSION,
  ICP_SYSTEM_PROMPT,
} from "@/lib/agents/prompts/icp-classifier"
import { getModelId } from "@/lib/ai/models"
import { getQualifierModel } from "@/lib/ai/deepseek"
import { TARGET_CITY_ALIASES, TARGET_MARKET_LABEL } from "@/lib/discovery/geography"
import { quoteExistsInCorpus } from "@/lib/scraping/utils"

export const EXCLUSION_PATTERNS: Array<{ id: string; re: RegExp }> = [
  { id: "ota", re: /\b(airbnb\.com|booking\.com|vrbo|expedia|despegar)\b/i },
  { id: "hotel_chain", re: /\b(cadena hotelera|hotel boutique|marriott|hilton|selina)\b/i },
  { id: "single_host", re: /\b(mi loft|mi apartamento en airbnb|nuestro unico apartamento)\b/i },
  { id: "sales_only", re: /\b(compra tu apartamento|planes de pago|venta de proyectos)\b/i },
  {
    id: "pms_competitor",
    re: /\b(guesty|hostfully|lodgify|hospitable|kunas|bnbsale|precios de (la )?api|pricing api)\b/i,
  },
  {
    id: "marketplace_app",
    re: /\b(nuestra app|disponible (ahora )?en (apple|app) store|google play|app store|descarga(r)? (la )?app|amoblados app)\b/i,
  },
  {
    id: "listing_platform",
    re: /\b(anuncia tu amoblado|publica en \d+ minutos|comparativa de (las )?plataformas|plataformas asociadas|plataformas aliadas)\b/i,
  },
  { id: "coworking", re: /\b(coworking|coliving)\b/i },
  { id: "franchise", re: /\bfranquicia\b/i },
]

export function matchIcpExclusionIds(corpus: string): string[] {
  return EXCLUSION_PATTERNS.filter((pattern) => pattern.re.test(corpus)).map(
    (pattern) => pattern.id
  )
}

export function validateEvidence(items: EvidenceItem[], corpus: string): {
  valid: EvidenceItem[]
  invalid: EvidenceItem[]
} {
  const valid: EvidenceItem[] = []
  const invalid: EvidenceItem[] = []
  for (const item of items) {
    if (quoteExistsInCorpus(item.quote, corpus)) valid.push(item)
    else invalid.push(item)
  }
  return { valid, invalid }
}

/**
 * Keep confidence when verified quotes remain. Only force "baja" when every
 * citation failed verification (otherwise one bad paraphrase tanks good ICPs).
 */
export function applyEvidenceGate(
  llm: LlmQualification,
  valid: EvidenceItem[],
  invalid: EvidenceItem[]
): LlmQualification {
  if (invalid.length === 0) {
    return { ...llm, evidencia: valid }
  }

  if (valid.length > 0) {
    const nivel =
      llm.nivel_confianza === "alta" && invalid.length > valid.length
        ? "media"
        : llm.nivel_confianza

    return {
      ...llm,
      evidencia: valid,
      nivel_confianza: nivel,
    }
  }

  return {
    ...llm,
    evidencia: valid,
    nivel_confianza: "baja",
    razon_descarte:
      llm.razon_descarte ??
      `Ninguna cita de evidencia fue verificable en el texto scrapeado (${invalid.length} descartadas)`,
  }
}

const EXPLICIT_FOREIGN_GEO =
  /\b(españa|spain|málaga|malaga|benalmádena|benalmadena|torremolinos|costa del sol|andalucía|andalucia)\b/i

function normalizeGeo(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

/**
 * Campaign targets short-stay operators in the configured Colombian tourist cities.
 * Search-query location is never proof; the gate uses model-extracted cities plus
 * explicit foreign geographic text from the scraped corpus.
 */
export function applyGeographyGate(
  llm: LlmQualification,
  corpus: string
): LlmQualification {
  const normalizedCities = llm.ciudades.map(normalizeGeo)
  const hasTargetCity = normalizedCities.some((city) =>
    TARGET_CITY_ALIASES.some((target) => city.includes(target))
  )
  const hasOnlyNonTargetCities =
    normalizedCities.length > 0 && !hasTargetCity
  const explicitForeignLocation = EXPLICIT_FOREIGN_GEO.test(corpus)

  if (!hasOnlyNonTargetCities && !explicitForeignLocation) return llm
  if (hasTargetCity && !explicitForeignLocation) return llm

  const detected =
    llm.ciudades.length > 0 ? llm.ciudades.join(", ") : "ubicación extranjera"

  return {
    ...llm,
    es_icp: false,
    score: Math.min(llm.score, 15),
    nivel_confianza: "alta",
    razon_descarte: `Fuera del mercado geográfico objetivo (${TARGET_MARKET_LABEL}, Colombia). Ubicación detectada: ${detected}.`,
  }
}

function applyDeterministicExclusions(
  llm: LlmQualification,
  corpus: string
): { llm: LlmQualification; matched: string[] } {
  const matched = matchIcpExclusionIds(corpus)
  if (matched.length === 0) return { llm, matched }

  return {
    matched,
    llm: {
      ...llm,
      es_icp: false,
      score: Math.min(llm.score, 25),
      nivel_confianza: llm.nivel_confianza === "alta" ? "media" : llm.nivel_confianza,
      razon_descarte:
        llm.razon_descarte ??
        `Descarte determinista por señales de exclusión: ${matched.join(", ")}`,
    },
  }
}

function toQualification(
  llm: LlmQualification,
  opts: {
    promptVersion: string
    modelId: string
    inputTokens: number | null
    outputTokens: number | null
    evidenceValidated: boolean
  }
): Qualification {
  return {
    esIcp: llm.es_icp,
    score: llm.score,
    unidadesEstimadas: llm.unidades_estimadas,
    ciudades: llm.ciudades,
    tieneCtaPropietarios: llm.tiene_cta_propietarios,
    evidencia: llm.evidencia,
    razonDescarte: llm.razon_descarte,
    contactoEmail: llm.contacto_detectado.email,
    contactoTelefono: llm.contacto_detectado.telefono,
    contactoWhatsapp: llm.contacto_detectado.whatsapp,
    nivelConfianza: llm.nivel_confianza,
    promptVersion: opts.promptVersion,
    modelId: opts.modelId,
    inputTokens: opts.inputTokens,
    outputTokens: opts.outputTokens,
    evidenceValidated: opts.evidenceValidated,
  }
}

export async function qualifyLead(snapshot: ScrapeSnapshot): Promise<Qualification> {
  const modelId = getModelId()

  const { output, usage } = await generateText({
    model: getQualifierModel(),
    system: ICP_SYSTEM_PROMPT,
    prompt: buildIcpUserPrompt({
      domain: snapshot.domain,
      seedUrl: snapshot.seedUrl,
      combinedText: snapshot.combinedText,
    }),
    output: Output.object({
      schema: llmQualificationSchema,
    }),
  })

  if (!output) {
    throw new Error("Qualifier returned empty structured output")
  }

  const { valid, invalid } = validateEvidence(output.evidencia, snapshot.combinedText)
  const withEvidence = applyEvidenceGate(output, valid, invalid)
  const withGeography = applyGeographyGate(withEvidence, snapshot.combinedText)
  const gated = applyDeterministicExclusions(withGeography, snapshot.combinedText)

  return toQualification(gated.llm, {
    promptVersion: ICP_PROMPT_VERSION,
    modelId,
    inputTokens: usage?.inputTokens ?? null,
    outputTokens: usage?.outputTokens ?? null,
    evidenceValidated: invalid.length === 0,
  })
}
