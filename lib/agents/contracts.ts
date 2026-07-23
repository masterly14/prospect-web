import { z } from "zod"

export const leadStatusSchema = z.enum([
  "queued",
  "scraping",
  "qualifying",
  "awaiting_review",
  "enriching",
  "ready",
  "rejected",
  "failed",
])

export const confidenceLevelSchema = z.enum(["alta", "media", "baja"])

export const pageTypeSchema = z.enum([
  "home",
  "about",
  "services",
  "owners",
  "contact",
  "other",
])

export const seedLeadSchema = z.object({
  domain: z.string().min(1),
  seedUrl: z.string().url(),
  companyName: z.string().optional(),
})

export const contactInfoSchema = z.object({
  email: z.string().nullable(),
  telefono: z.string().nullable(),
  whatsapp: z.string().nullable(),
})

export const scrapePageResultSchema = z.object({
  url: z.string().url(),
  pageType: pageTypeSchema,
  title: z.string().nullable(),
  metaDescription: z.string().nullable(),
  textContent: z.string(),
  contentHash: z.string(),
  emails: z.array(z.string()),
  phones: z.array(z.string()),
  whatsapp: z.string().nullable(),
  socialLinks: z.record(z.string(), z.string()).default({}),
  error: z.string().nullable(),
})

export const scrapeSnapshotSchema = z.object({
  domain: z.string(),
  seedUrl: z.string().url(),
  pages: z.array(scrapePageResultSchema),
  combinedText: z.string(),
  scrapedAt: z.string().datetime(),
})

export const evidenceItemSchema = z.object({
  url: z.string(),
  quote: z.string().min(1),
  signal: z.string().min(1),
})

export const llmQualificationSchema = z.object({
  es_icp: z.boolean(),
  score: z.number().int().min(0).max(100),
  unidades_estimadas: z.number().int().nullable(),
  ciudades: z.array(z.string()),
  tiene_cta_propietarios: z.boolean(),
  evidencia: z.array(evidenceItemSchema),
  razon_descarte: z.string().nullable(),
  contacto_detectado: contactInfoSchema,
  nivel_confianza: confidenceLevelSchema,
})

export const qualificationSchema = z.object({
  esIcp: z.boolean(),
  score: z.number().int().min(0).max(100),
  unidadesEstimadas: z.number().int().nullable(),
  ciudades: z.array(z.string()),
  tieneCtaPropietarios: z.boolean(),
  evidencia: z.array(evidenceItemSchema),
  razonDescarte: z.string().nullable(),
  contactoEmail: z.string().nullable(),
  contactoTelefono: z.string().nullable(),
  contactoWhatsapp: z.string().nullable(),
  nivelConfianza: confidenceLevelSchema,
  promptVersion: z.string(),
  modelId: z.string(),
  inputTokens: z.number().int().nullable(),
  outputTokens: z.number().int().nullable(),
  evidenceValidated: z.boolean(),
})

export const reviewDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().optional(),
})

export const enrichmentSchema = z.object({
  founderName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  socialLinks: z.record(z.string(), z.string()).default({}),
  source: z.string(),
})

export type SeedLead = z.infer<typeof seedLeadSchema>
export type ScrapePageResult = z.infer<typeof scrapePageResultSchema>
export type ScrapeSnapshot = z.infer<typeof scrapeSnapshotSchema>
export type EvidenceItem = z.infer<typeof evidenceItemSchema>
export type LlmQualification = z.infer<typeof llmQualificationSchema>
export type Qualification = z.infer<typeof qualificationSchema>
export type ReviewDecision = z.infer<typeof reviewDecisionSchema>
export type Enrichment = z.infer<typeof enrichmentSchema>
export type LeadStatus = z.infer<typeof leadStatusSchema>
