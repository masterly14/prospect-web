import { scrapeSite } from "@/lib/scraping/scrape-site"

export type ContactProbe = {
  hasPhone: boolean
  enrichable: boolean
  phone: string | null
  whatsapp: string | null
  email: string | null
  pageCount: number
  error: string | null
}

/**
 * Light scrape to decide if a discovery candidate is worth the full pipeline.
 * Phone/WhatsApp => promote. Email or contact page without phone => enrichable.
 */
export async function probeContact(seedUrl: string): Promise<ContactProbe> {
  try {
    const snapshot = await scrapeSite(seedUrl, {
      maxPages: 3,
      timeoutMs: 35_000,
      delayMs: 300,
    })

    const phones = [...new Set(snapshot.pages.flatMap((page) => page.phones))]
    const emails = [...new Set(snapshot.pages.flatMap((page) => page.emails))]
    const whatsapp = snapshot.pages.map((page) => page.whatsapp).find(Boolean) ?? null
    const hasContactPage = snapshot.pages.some((page) => page.pageType === "contact")
    const hasPhone = Boolean(phones[0] || whatsapp)
    const enrichable = hasPhone || Boolean(emails[0]) || hasContactPage

    return {
      hasPhone,
      enrichable,
      phone: phones[0] ?? null,
      whatsapp,
      email: emails[0] ?? null,
      pageCount: snapshot.pages.length,
      error: null,
    }
  } catch (error) {
    return {
      hasPhone: false,
      enrichable: false,
      phone: null,
      whatsapp: null,
      email: null,
      pageCount: 0,
      error: error instanceof Error ? error.message : "probe failed",
    }
  }
}
