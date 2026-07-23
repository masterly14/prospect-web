import { createHash } from "node:crypto"

const KEY_PAGE_PATTERNS: Array<{ type: "about" | "services" | "owners" | "contact"; patterns: RegExp[] }> = [
  {
    type: "about",
    patterns: [/nosotros/i, /sobre[-_]?nosotros/i, /about/i, /quien(?:es)?[-_]?somos/i, /our[-_]?story/i],
  },
  {
    type: "services",
    patterns: [/servicios/i, /services/i, /que[-_]?hacemos/i, /oferta/i],
  },
  {
    type: "owners",
    patterns: [
      /propietarios/i,
      /owners/i,
      /aliados/i,
      /publica[-_]?tu[-_]?propiedad/i,
      /partners?/i,
      /anfitrion/i,
    ],
  },
  {
    type: "contact",
    patterns: [/contacto/i, /contact/i, /hablemos/i],
  },
]

export function normalizeDomain(input: string): string {
  let value = input.trim().toLowerCase()
  if (!value.includes("://")) {
    value = `https://${value}`
  }
  const url = new URL(value)
  return url.hostname.replace(/^www\./, "")
}

export function normalizeUrl(input: string, base?: string): string {
  const url = new URL(input, base)
  url.hash = ""
  // Prefer https for storage consistency
  if (url.protocol === "http:") {
    url.protocol = "https:"
  }
  let href = url.href
  if (href.endsWith("/") && url.pathname !== "/") {
    href = href.slice(0, -1)
  }
  return href
}

export function classifyPageType(url: string): "home" | "about" | "services" | "owners" | "contact" | "other" {
  const pathname = new URL(url).pathname.replace(/\/$/, "") || "/"
  if (pathname === "/" || pathname === "") return "home"
  for (const entry of KEY_PAGE_PATTERNS) {
    if (entry.patterns.some((re) => re.test(pathname) || re.test(url))) {
      return entry.type
    }
  }
  return "other"
}

export function hashContent(text: string): string {
  return createHash("sha256").update(text).digest("hex")
}

export function extractEmails(text: string): string[] {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? []
  return [...new Set(matches.map((e) => e.toLowerCase()))]
}

export function extractPhones(text: string): string[] {
  const matches = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/g) ?? []
  return [
    ...new Set(
      matches
        .map((p) => p.replace(/[^\d+]/g, ""))
        .filter((p) => p.replace(/\D/g, "").length >= 7)
    ),
  ]
}

export function extractWhatsapp(text: string, hrefs: string[]): string | null {
  for (const href of hrefs) {
    if (/wa\.me|whatsapp\.com/i.test(href)) return href
  }
  const match = text.match(/whats?app[:\s]*([+\d\s()-]{7,})/i)
  return match?.[1]?.trim() ?? null
}

export function extractSocialLinks(hrefs: string[]): Record<string, string> {
  const social: Record<string, string> = {}
  for (const href of hrefs) {
    try {
      const host = new URL(href).hostname.replace(/^www\./, "")
      if (host.includes("linkedin.com") && !social.linkedin) social.linkedin = href
      if (host.includes("instagram.com") && !social.instagram) social.instagram = href
      if ((host.includes("facebook.com") || host === "fb.com") && !social.facebook) social.facebook = href
      if (host.includes("x.com") || host.includes("twitter.com")) {
        if (!social.twitter) social.twitter = href
      }
    } catch {
      // ignore invalid hrefs
    }
  }
  return social
}

export function pickKeyInternalLinks(homeUrl: string, hrefs: string[], maxExtra = 5): string[] {
  const home = new URL(homeUrl)
  const homeHost = home.hostname.replace(/^www\./, "")
  const candidates: Array<{ url: string; score: number }> = []

  for (const href of hrefs) {
    try {
      const absolute = normalizeUrl(href, homeUrl)
      const url = new URL(absolute)
      const host = url.hostname.replace(/^www\./, "")
      if (host !== homeHost) continue
      if (url.pathname === home.pathname) continue
      const pageType = classifyPageType(absolute)
      if (pageType === "other") continue
      const score =
        pageType === "owners" ? 5 : pageType === "services" ? 4 : pageType === "about" ? 3 : pageType === "contact" ? 2 : 1
      candidates.push({ url: absolute, score })
    } catch {
      // skip
    }
  }

  candidates.sort((a, b) => b.score - a.score)
  const seen = new Set<string>()
  const selected: string[] = []
  for (const c of candidates) {
    if (seen.has(c.url)) continue
    seen.add(c.url)
    selected.push(c.url)
    if (selected.length >= maxExtra) break
  }
  return selected
}

export function truncateText(text: string, maxChars: number): string {
  const normalized = text.replace(/\s+/g, " ").trim()
  if (normalized.length <= maxChars) return normalized
  return `${normalized.slice(0, maxChars)}…`
}

function normalizeForQuoteMatch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * True if the quote (or a substantial contiguous chunk) appears in the corpus.
 * Soft matching absorbs light LLM paraphrase / punctuation drift without
 * accepting fully invented quotes.
 */
export function quoteExistsInCorpus(quote: string, corpus: string): boolean {
  const nQuote = normalizeForQuoteMatch(quote)
  const nCorpus = normalizeForQuoteMatch(corpus)
  if (!nQuote) return false
  if (nCorpus.includes(nQuote)) return true

  const words = nQuote.split(" ").filter(Boolean)
  if (words.length < 8) return false

  const chunkSize = Math.min(12, words.length)
  for (let i = 0; i <= words.length - chunkSize; i++) {
    const chunk = words.slice(i, i + chunkSize).join(" ")
    if (nCorpus.includes(chunk)) return true
  }
  return false
}
