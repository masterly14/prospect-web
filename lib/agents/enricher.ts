import type { Enrichment, ScrapeSnapshot } from "@/lib/agents/contracts"

const FOUNDER_PATTERNS = [
  /fundad[oa]r?\s*[:\-–]?\s*([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/i,
  /ceo\s*[:\-–]?\s*([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/i,
  /representante\s+legal\s*[:\-–]?\s*([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/i,
]

/**
 * MVP enrichment: only data already present on scraped pages / detected links.
 * No RUES, LinkedIn search, or external discovery.
 */
export function enrichFromSnapshot(snapshot: ScrapeSnapshot): Enrichment {
  const emails = [...new Set(snapshot.pages.flatMap((p) => p.emails))]
  const phones = [...new Set(snapshot.pages.flatMap((p) => p.phones))]
  const whatsapp = snapshot.pages.map((p) => p.whatsapp).find(Boolean) ?? null
  const socialLinks = snapshot.pages.reduce<Record<string, string>>((acc, page) => {
    return { ...acc, ...page.socialLinks }
  }, {})

  let founderName: string | null = null
  for (const pattern of FOUNDER_PATTERNS) {
    const match = snapshot.combinedText.match(pattern)
    if (match?.[1]) {
      founderName = match[1].trim()
      break
    }
  }

  return {
    founderName,
    email: emails[0] ?? null,
    phone: phones[0] ?? null,
    whatsapp,
    socialLinks,
    source: "site_snapshot",
  }
}
