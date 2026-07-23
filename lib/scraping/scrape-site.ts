import type { BrowserClient } from "@/lib/scraping/browser"
import { createPlaywrightBrowserClient } from "@/lib/scraping/browser"
import type { ScrapePageResult, ScrapeSnapshot } from "@/lib/agents/contracts"
import {
  classifyPageType,
  extractEmails,
  extractPhones,
  extractSocialLinks,
  extractWhatsapp,
  hashContent,
  normalizeDomain,
  normalizeUrl,
  pickKeyInternalLinks,
  truncateText,
} from "@/lib/scraping/utils"

export type ScrapeOptions = {
  maxPages?: number
  timeoutMs?: number
  maxCharsPerPage?: number
  delayMs?: number
  browser?: BrowserClient
}

async function sleep(ms: number) {
  if (ms <= 0) return
  await new Promise((resolve) => setTimeout(resolve, ms))
}

async function isAllowedByRobots(seedUrl: string, userAgent = "RealStatePilotCRM"): Promise<{
  allowed: boolean
  robotsUrl: string
  detail?: string
}> {
  const origin = new URL(seedUrl).origin
  const robotsUrl = `${origin}/robots.txt`
  try {
    const res = await fetch(robotsUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": userAgent },
    })
    if (res.status === 404) {
      return { allowed: true, robotsUrl, detail: "robots.txt not found — proceeding carefully" }
    }
    if (!res.ok) {
      return { allowed: true, robotsUrl, detail: `robots.txt HTTP ${res.status} — proceeding carefully` }
    }
    const body = await res.text()
    const lines = body.split(/\r?\n/)
    let applies = false
    const disallows: string[] = []
    for (const raw of lines) {
      const line = raw.split("#")[0]?.trim() ?? ""
      if (!line) continue
      const [key, ...rest] = line.split(":")
      const value = rest.join(":").trim()
      if (/^user-agent$/i.test(key ?? "")) {
        applies = value === "*" || value.toLowerCase().includes("realstatepilot")
        continue
      }
      if (applies && /^disallow$/i.test(key ?? "")) {
        disallows.push(value)
      }
    }
    if (disallows.some((d) => d === "/" || d === "/*")) {
      return { allowed: false, robotsUrl, detail: "Disallow: / for matching user-agent" }
    }
    return { allowed: true, robotsUrl }
  } catch (error) {
    return {
      allowed: true,
      robotsUrl,
      detail: `robots.txt fetch failed (${error instanceof Error ? error.message : "unknown"}) — proceeding carefully`,
    }
  }
}

function toPageResult(
  url: string,
  page: Awaited<ReturnType<BrowserClient["fetchPage"]>>,
  maxCharsPerPage: number
): ScrapePageResult {
  const text = truncateText(page.textContent, maxCharsPerPage)
  return {
    url: normalizeUrl(page.finalUrl || url),
    pageType: classifyPageType(page.finalUrl || url),
    title: page.title,
    metaDescription: page.metaDescription,
    textContent: text,
    contentHash: hashContent(text || `error:${url}`),
    emails: extractEmails(`${text} ${page.html}`),
    phones: extractPhones(text),
    whatsapp: extractWhatsapp(text, page.hrefs),
    socialLinks: extractSocialLinks(page.hrefs),
    error: text.length < 40 ? "Page text too short" : null,
  }
}

async function scrapeOnePage(
  browser: BrowserClient,
  url: string,
  options: Required<Pick<ScrapeOptions, "timeoutMs" | "maxCharsPerPage">>
): Promise<{ result: ScrapePageResult; hrefs: string[] }> {
  try {
    const page = await browser.fetchPage(url, options.timeoutMs)
    return {
      result: toPageResult(url, page, options.maxCharsPerPage),
      hrefs: page.hrefs,
    }
  } catch (error) {
    return {
      result: {
        url: normalizeUrl(url),
        pageType: classifyPageType(url),
        title: null,
        metaDescription: null,
        textContent: "",
        contentHash: hashContent(`error:${url}`),
        emails: [],
        phones: [],
        whatsapp: null,
        socialLinks: {},
        error: error instanceof Error ? error.message : "Unknown scrape error",
      },
      hrefs: [],
    }
  }
}

export async function scrapeSite(seedUrlInput: string, options: ScrapeOptions = {}): Promise<ScrapeSnapshot> {
  const maxPages = options.maxPages ?? Number(process.env.SCRAPER_MAX_PAGES ?? 6)
  const timeoutMs = options.timeoutMs ?? Number(process.env.SCRAPER_TIMEOUT_MS ?? 30000)
  const maxCharsPerPage = options.maxCharsPerPage ?? Number(process.env.SCRAPER_MAX_CHARS_PER_PAGE ?? 12000)
  const delayMs = options.delayMs ?? Number(process.env.SCRAPER_DELAY_MS ?? 500)

  const seedUrl = normalizeUrl(seedUrlInput.startsWith("http") ? seedUrlInput : `https://${seedUrlInput}`)
  const domain = normalizeDomain(seedUrl)

  const robots = await isAllowedByRobots(seedUrl)
  if (!robots.allowed) {
    throw new Error(`Scraping blocked by robots.txt (${robots.robotsUrl}): ${robots.detail}`)
  }

  const ownsBrowser = !options.browser
  const browser = options.browser ?? (await createPlaywrightBrowserClient())

  try {
    const home = await scrapeOnePage(browser, seedUrl, { timeoutMs, maxCharsPerPage })
    await sleep(delayMs)

    const keyLinks = pickKeyInternalLinks(seedUrl, home.hrefs, Math.max(0, maxPages - 1))
    const pages: ScrapePageResult[] = [home.result]
    const seen = new Set([home.result.url])

    for (const link of keyLinks) {
      if (pages.length >= maxPages) break
      if (seen.has(link)) continue
      seen.add(link)
      const page = await scrapeOnePage(browser, link, { timeoutMs, maxCharsPerPage })
      pages.push(page.result)
      await sleep(delayMs)
    }

    const usable = pages.filter((p) => p.textContent.length >= 40)
    if (usable.length === 0) {
      throw new Error(`No usable page text scraped for ${domain}`)
    }

    const combinedText = pages
      .map((p) => `### ${p.pageType.toUpperCase()} | ${p.url}\nTitle: ${p.title ?? ""}\n${p.textContent}`)
      .join("\n\n")

    return {
      domain,
      seedUrl,
      pages,
      combinedText: truncateText(combinedText, maxCharsPerPage * maxPages),
      scrapedAt: new Date().toISOString(),
    }
  } finally {
    if (ownsBrowser) {
      await browser.close()
    }
  }
}
